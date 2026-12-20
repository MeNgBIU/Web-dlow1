"""SIMULATED MetaTrader5 module with SYNTHETIC accounts. It is never evidence of a broker connection.

It copies the parts of the official API the Reader uses, including the journal file a terminal writes, so the
tests run the same code path as a live slot. All logins, passwords and deals below are invented.
"""
import datetime as dt
import time
from types import SimpleNamespace as NS

A, B, R = "SIM-Lirunex-Demo", "SIM-Lirunex-Demo2", "SIM-Lirunex-Real"
CLOCK = {A: 2, B: 0, R: 0}  # server clock in winter, hours ahead of UTC (A: "NY+7", B and R: "UTC")


def _t(server, text):
    """UTC text -> server wall time as epoch seconds, the way MT5 returns it."""
    return int(dt.datetime.fromisoformat(text + "+00:00").timestamp()) + CLOCK[server] * 3600


def _deal(server, ticket, when, kind, profit, commission=0.0, swap=0.0, fee=0.0, symbol="XAUUSD", volume=0.1, entry=1, position=0):
    d = NS(ticket=ticket, time=_t(server, when), type=kind, entry=entry, symbol=symbol, volume=volume, position_id=position)
    d.profit, d.commission, d.swap = float(profit), float(commission), float(swap)
    if fee is not None:
        d.fee = float(fee)
    return d


DEALS_A = [
    _deal(A, 1001, "2026-12-03T02:00:00", 1, 12.5, -0.5, -0.2, -0.05),
    _deal(A, 1001, "2026-12-03T02:00:00", 1, 12.5, -0.5, -0.2, -0.05),  # duplicate ticket
    _deal(A, 1002, "2026-12-03T03:00:00", 2, 500, symbol="", volume=0),  # deposit
    _deal(A, 1003, "2026-12-04T05:00:00", 0, -2),
    _deal(A, 901, "2026-11-10T16:59:59", 0, 1),  # 10 November in Cambodia
    _deal(A, 902, "2026-11-10T17:00:00", 0, 2),  # 11 November in Cambodia
    _deal(A, 801, "2026-10-05T03:00:00", 2, 100, symbol="", volume=0),  # October: a deposit and nothing else
]
DEALS_B = [
    _deal(B, 1001, "2026-12-03T02:00:00", 0, -3.1, -0.15, symbol="EURUSD", entry=1),  # same ticket number as A
    _deal(B, 1003, "2026-12-08T08:00:00", 1, 20, symbol="EURUSD"),
    _deal(B, 1004, "2026-12-08T08:30:00", 8, -0.25, symbol="", volume=0),  # daily commission posting
    _deal(B, 1005, "2026-12-09T08:30:00", 5, 7, symbol="", volume=0),  # correction: must be flagged
]
# One position opened with a cost of 1.00 and closed in two parts, one of them a loss only because of that cost.
DEALS_P = [
    _deal(A, 2001, "2026-11-30T16:00:00", 0, 0, -1.0, entry=0, volume=0.4, position=2001),  # 30 November in Cambodia
    _deal(A, 2002, "2026-12-01T03:00:00", 1, 10, volume=0.1, position=2001),
    _deal(A, 2003, "2026-12-02T03:00:00", 1, 0.5, swap=-0.1, volume=0.3, position=2001),
    _deal(A, 2004, "2026-12-02T04:00:00", 2, 1000, symbol="", volume=0),
]
DEALS_R = [_deal(R, 1001, "2026-12-03T02:00:00", 1, 7.5, -0.25)]  # same ticket number as A and B

# (server, login): investor password, main password, extra behaviour
ACCOUNTS = {
    (A, 5550001): dict(investor="sim-investor-A", master="sim-master-A", deals=DEALS_A),
    (B, 5550001): dict(investor="sim-investor-B", master="sim-master-B", deals=DEALS_B),
    (B, 5550002): dict(investor="sim-investor-C", currency="USC", deals=[_deal(B, 1001, "2026-12-03T02:00:00", 0, 150, fee=None)]),
    (A, 5550003): dict(investor="sim-real", mode=2, deals=[]),
    (A, 5550004): dict(investor="sim-mismatch", shown=5559999, deals=[]),
    (A, 5550005): dict(investor="sim-unproven", silent=True, deals=[]),
    (A, 5550006): dict(investor="sim-nohistory", deals=None),
    (A, 5550007): dict(investor="sim-slow", deals=DEALS_A, delay=1.5),
    (A, 5550008): dict(investor="sim-changes", deals=DEALS_A, changes=True),
    (A, 5550009): dict(investor="sim-loading", deals=DEALS_A, loading=4),  # empty answers right after the sign-in
    (B, 5550009): dict(investor="sim-archived", deals=DEALS_B, balance=1234.56),  # the broker keeps only newer deals
    (A, 5550010): dict(investor="sim-partial", deals=DEALS_P, floating=-4.25),
    # Invented accounts of the "real" kind: no money and no broker.
    (R, 5550001): dict(investor="sim-investor-R", master="sim-master-R", mode=2, deals=DEALS_R),
    (R, 5550002): dict(investor="sim-demo-on-real", deals=[]),
    (R, 5550003): dict(investor="sim-contest", mode=1, deals=[]),
    (R, 5550004): dict(investor="sim-unproven-real", mode=2, silent=True, deals=[]),
}


class SimulatedMT5:
    ACCOUNT_TRADE_MODE_DEMO, ACCOUNT_TRADE_MODE_CONTEST, ACCOUNT_TRADE_MODE_REAL = 0, 1, 2
    RES_S_OK, RES_E_AUTH_FAILED, RES_E_INTERNAL_FAIL_TIMEOUT = 1, -6, -10005
    DEAL_TYPE_BUY, DEAL_TYPE_SELL, DEAL_TYPE_BALANCE, DEAL_TYPE_CREDIT, DEAL_TYPE_CHARGE, DEAL_TYPE_CORRECTION = range(6)
    DEAL_TYPE_BONUS, DEAL_TYPE_COMMISSION, DEAL_TYPE_COMMISSION_DAILY, DEAL_TYPE_COMMISSION_MONTHLY = 6, 7, 8, 9

    quotes = True  # False: market closed, quote times stand still

    def __init__(self, folder):
        self.folder, self.account, self.error, self.up = folder, None, 1, False
        self.reads = 0

    def _journal(self, text):
        log = self.folder.path / "logs" / f"{dt.datetime.now():%Y%m%d}.log"
        log.parent.mkdir(exist_ok=True)
        old = log.read_bytes().decode("utf-16") if log.exists() else ""
        log.write_bytes((old + f"XX\t0\t{dt.datetime.now():%H:%M:%S}.000\tNetwork\t{text}\r\n").encode("utf-16"))

    def initialize(self, path=None, login=None, password=None, server=None, timeout=60000, portable=False):
        self.up, self.path = True, path
        if login is None:  # like a real terminal without an account
            self.error = self.RES_E_INTERNAL_FAIL_TIMEOUT
            return False
        a = ACCOUNTS.get((server, login))
        if not a or password not in (a["investor"], a.get("master")):
            self._journal(f"'{login}': authorization on {server} failed (Invalid account)")
            self.error = self.RES_E_AUTH_FAILED
            return False
        investor = password == a["investor"]
        self.account, self.reads = dict(a, login=login, server=server, investor_login=investor), 0
        # A real terminal leaves account data behind. The slot reset has to remove it.
        (self.folder.path / "config").mkdir(exist_ok=True)
        (self.folder.path / "config" / "accounts.dat").write_text(str(login))
        (self.folder.path / "bases" / server).mkdir(parents=True, exist_ok=True)
        self._journal(f"'{login}': authorized on {server} through Access Server SIM")
        if not a.get("silent"):
            self._journal(f"'{login}': trading has been " + ("disabled - investor mode" if investor else "enabled - hedging mode"))
        return True

    def last_error(self):
        return (self.error, "simulated")

    def terminal_info(self):
        return NS(connected=self.account is not None, path=str(self.folder.path), data_path=str(self.folder.path)) if self.up else None

    def account_info(self):
        a = self.account
        if not a:
            return None
        trading = not a["investor_login"] or bool(a.get("changes") and self.reads > 2)
        unique = {d.ticket: d for d in a["deals"] or ()}.values()
        balance = round(sum(d.profit + d.commission + d.swap + getattr(d, "fee", 0.0) for d in unique if d.type != self.DEAL_TYPE_CREDIT), 2)
        floating = a.get("floating", 0.0)
        return NS(
            equity=round(a.get("balance", balance) + floating, 2),
            profit=floating,
            credit=0.0,
            login=a.get("shown", a["login"]),
            server=a["server"],
            currency=a.get("currency", "USD"),
            currency_digits=2,
            balance=a.get("balance", balance),
            trade_mode=a.get("mode", 0),
            trade_allowed=trading,
        )

    def symbols_get(self):
        now = time.time() if self.quotes else 1_700_000_000
        return (NS(name="EURUSD", time=int(now) - 40 + CLOCK[self.account["server"]] * 3600), NS(name="OLD", time=0))

    def history_deals_get(self, start, end):
        a = self.account
        self.reads += 1
        time.sleep(a.get("delay", 0))
        if a["deals"] is None:
            return None
        if self.reads <= a.get("loading", 0):
            return ()
        return tuple(d for d in a["deals"] if start <= d.time < end)

    def shutdown(self):
        self.account, self.up = None, False
