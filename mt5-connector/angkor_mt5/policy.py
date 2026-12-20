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
    "bad-credentials terminal-unavailable wrong-terminal timeout identity-mismatch not-demo not-real not-read-only "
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


def check_account(mt, login, server, kind="demo"):
    """Connected, exactly the expected account and kind ('demo' or 'real', never contest), trading switched off."""
    terminal, a = mt.terminal_info(), mt.account_info()
    if not terminal or not terminal.connected or not a:
        raise Refused("not-connected")
    if int(a.login) != int(login) or a.server != server:
        raise Refused("identity-mismatch")
    if a.trade_mode != (mt.ACCOUNT_TRADE_MODE_REAL if kind == "real" else mt.ACCOUNT_TRADE_MODE_DEMO):
        raise Refused("not-real" if kind == "real" else "not-demo")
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


def matches_balance(mt, deals, account):
    """Does the whole history add up to the balance MT5 shows? If so, no deal is missing and none is counted twice.

    Credit is kept apart from the balance in MT5. A broker may archive old deals, so False is a warning, not an error.
    """
    unique = {d.ticket: d for d in deals if d.type != mt.DEAL_TYPE_CREDIT}
    total = decimal.Decimal(0)
    for d in unique.values():
        for field in ("profit", "commission", "swap", "fee"):
            total += decimal.Decimal(money(getattr(d, field, None)) or 0)
    unit = decimal.Decimal(1).scaleb(-int(getattr(account, "currency_digits", 2)))
    return abs(total - decimal.Decimal(money(account.balance))) < unit


def clock_offset(first, second):
    """Seconds the server clock is ahead of UTC, from two (newest quote time, real UTC time) readings, or None.

    Only a quote clock that runs in step with real time counts: a closed market proves nothing.
    """
    (quote1, real1), (quote2, real2) = first, second
    if quote2 <= quote1 or abs((quote2 - quote1) - (real2 - real1)) > 90:
        return None
    offset = round((quote2 - real2) / 1800) * 1800
    return offset if abs(quote2 - real2 - offset) <= 90 and -12 * 3600 <= offset <= 14 * 3600 else None


FIELDS = ("profit", "commission", "swap", "fee")
MICRO = decimal.Decimal("0.000001")


def _amount(deal, field):
    """The value the website stores: at most six decimals, half away from zero."""
    return decimal.Decimal(money(getattr(deal, field, None)) or 0).quantize(MICRO, decimal.ROUND_HALF_UP)


def month_summary(deals, zone):
    """Every Cambodia month the broker has: number of deals and their sum. The website compares it with what it stored."""
    out = {}
    for d in {d.ticket: d for d in deals}.values():
        key = (dt.datetime(1970, 1, 1) + dt.timedelta(seconds=to_utc(int(d.time), zone) + 7 * 3600)).strftime("%Y-%m")
        count, total = out.get(key, (0, decimal.Decimal(0)))
        out[key] = (count + 1, total + sum(_amount(d, f) for f in FIELDS))
    return {k: [n, format(total, "f")] for k, (n, total) in out.items()}


def opening_costs(mt, deals):
    """Each closing deal's share of what its position cost to open, by closed volume.

    These costs were booked on the opening day. The website uses the share only to decide whether a trade won or lost.
    """
    open_now, share = {}, {}
    for d in sorted({d.ticket: d for d in deals}.values(), key=lambda d: (d.time, d.ticket)):
        position = getattr(d, "position_id", 0)
        if d.type not in (mt.DEAL_TYPE_BUY, mt.DEAL_TYPE_SELL) or not position:
            continue
        volume, cost = open_now.get(position, (decimal.Decimal(0), decimal.Decimal(0)))
        size = decimal.Decimal(money(float(d.volume)))
        if d.entry == 0:
            cost += sum(_amount(d, f) for f in FIELDS[1:])
            open_now[position] = (volume + size, cost)
            continue
        closed = volume if d.entry == 2 else min(size, volume)
        part = cost if closed == volume else (cost * closed / volume).quantize(MICRO, decimal.ROUND_HALF_UP)
        share[d.ticket] = part
        open_now[position] = (size - volume if d.entry == 2 else volume - closed, cost - part)
    return share


def convert_deals(mt, deals, start, end, zone):
    """Deals inside [start, end) UTC seconds, once per ticket, with every ledger type named."""
    costs = opening_costs(mt, deals)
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
            "position": str(getattr(d, "position_id", 0)),
            "open_cost": format(costs.get(d.ticket, decimal.Decimal(0)), "f"),
            "symbol": str(d.symbol or "")[:40],
            "volume": float(d.volume or 0),
            "profit": money(d.profit),
            "commission": money(getattr(d, "commission", None)),
            "swap": money(getattr(d, "swap", None)),
            "fee": money(getattr(d, "fee", None)),
        }
    return sorted(out.values(), key=lambda x: (x["time"], x["ticket"]))
