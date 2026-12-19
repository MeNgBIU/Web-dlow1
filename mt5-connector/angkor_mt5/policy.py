"""Pure rules: who is connected, is it provably read-only, and how deals and times are converted."""
import datetime as dt
import decimal
import math
import re
from zoneinfo import ZoneInfo


class Refused(Exception):
    """A stable, secret-free code. Nothing else about a failure ever leaves the connector."""

    def __init__(self, code):
        super().__init__(code)
        self.code = code


CODES = frozenset(
    "bad-credentials terminal-unavailable wrong-terminal timeout identity-mismatch not-demo not-read-only "
    "readonly-unproven bad-currency sealed-invalid history-unavailable not-connected credential-exposed "
    "unsupported-server worker-error slot-dirty".split()
)

DEAL_NAMES = (
    "DEAL_TYPE_BUY DEAL_TYPE_SELL DEAL_TYPE_BALANCE DEAL_TYPE_CREDIT DEAL_TYPE_CHARGE DEAL_TYPE_CORRECTION "
    "DEAL_TYPE_BONUS DEAL_TYPE_COMMISSION DEAL_TYPE_COMMISSION_DAILY DEAL_TYPE_COMMISSION_MONTHLY "
    "DEAL_TYPE_COMMISSION_AGENT_DAILY DEAL_TYPE_COMMISSION_AGENT_MONTHLY DEAL_TYPE_INTEREST "
    "DEAL_TYPE_BUY_CANCELED DEAL_TYPE_SELL_CANCELED DEAL_DIVIDEND DEAL_DIVIDEND_FRANKED DEAL_TAX"
).split()


def journal_access(lines, login):
    """Last access state the terminal's own journal reports for this login: 'investor', 'trading' or None."""
    state = None
    tag = f"'{login}':"
    for line in lines:
        if tag not in line:
            continue
        if "trading has been disabled - investor mode" in line:
            state = "investor"
        elif "trading has been enabled" in line and "one click" not in line:
            state = "trading"
    return state


def check_account(mt, login, server):
    """Connected, exactly the expected account, demo, and trading switched off. Returns account_info()."""
    terminal, a = mt.terminal_info(), mt.account_info()
    if not terminal or not terminal.connected or not a:
        raise Refused("not-connected")
    if int(a.login) != int(login) or a.server != server:
        raise Refused("identity-mismatch")
    if a.trade_mode != mt.ACCOUNT_TRADE_MODE_DEMO:
        raise Refused("not-demo")
    if not re.fullmatch(r"[A-Z]{3,4}", a.currency or ""):
        raise Refused("bad-currency")
    allowed = getattr(a, "trade_allowed", None)
    if allowed is None:
        raise Refused("readonly-unproven")
    if allowed:
        raise Refused("not-read-only")
    return a


def to_utc(server_seconds, zone):
    """MT5 deal times are trade-server wall time written as epoch seconds. Convert them to real UTC seconds.

    zone: 'UTC', 'UTC+3', an IANA name such as 'Europe/Athens', or 'NY+7' (New York time + 7 h, the usual
    "New York close" server clock that follows US daylight saving).
    """
    m = re.fullmatch(r"UTC([+-]\d{1,2}(?:\.5)?)?", zone)
    if m:
        return server_seconds - int(float(m.group(1) or 0) * 3600)
    shift, name = 0, zone
    m = re.fullmatch(r"NY([+-]\d{1,2})", zone)
    if m:
        shift, name = int(m.group(1)) * 3600, "America/New_York"
    wall = dt.datetime(1970, 1, 1) + dt.timedelta(seconds=server_seconds - shift)
    return int(wall.replace(tzinfo=ZoneInfo(name)).timestamp())


def money(value):
    """Exact decimal text. MT5 returns doubles; repr is the shortest text that round-trips."""
    if value is None:
        return None
    if isinstance(value, float) and not math.isfinite(value):
        raise Refused("history-unavailable")
    return format(decimal.Decimal(repr(value) if isinstance(value, float) else str(value)), "f")


def convert_deals(mt, deals, start, end, zone):
    """Deals inside [start, end) UTC seconds, once per ticket, with every ledger type named."""
    names = {getattr(mt, n): n for n in DEAL_NAMES if hasattr(mt, n)}
    out = {}
    for d in deals:
        when = to_utc(int(d.time), zone)
        if not start <= when < end:
            continue
        out[str(d.ticket)] = {
            "ticket": str(d.ticket),
            "time": when,
            "type": names.get(d.type, "UNKNOWN_" + str(int(d.type))),
            "entry": int(getattr(d, "entry", 0)),
            "symbol": str(d.symbol or "")[:40],
            "volume": float(d.volume or 0),
            "profit": money(d.profit),
            "commission": money(getattr(d, "commission", None)),
            "swap": money(getattr(d, "swap", None)),
            "fee": money(getattr(d, "fee", None)),
        }
    return sorted(out.values(), key=lambda x: (x["time"], x["ticket"]))
