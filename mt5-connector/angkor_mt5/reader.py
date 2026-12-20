"""One read-only MT5 session in one slot. Uses the official MetaTrader5 package (or the simulator)."""
import datetime as dt
import os
import time

from .policy import Refused, check_account, clock_offset, convert_deals, journal_access, matches_balance, money, month_summary, to_utc

SINCE = 946684800  # 2000-01-01: the whole account history


class Reader:
    def __init__(self, mt, folder, evidence_wait=60.0, settle=0.6):
        self.mt, self.folder = mt, folder
        self.evidence_wait, self.settle = evidence_wait, settle
        self.account = None
        self.started = None
        self.quotes = self.offset = None  # server clock measurement
        self.unmatched = False  # this account's history does not add up to its balance

    def _own_terminal(self):
        """The package must be attached to this slot's terminal, never to another one on the machine."""
        t = self.mt.terminal_info()
        if not t:
            return False
        if os.path.normcase(os.path.realpath(t.path)) != os.path.normcase(os.path.realpath(self.folder.path)):
            raise Refused("wrong-terminal")
        return True

    def login(self, login, server, password, zone, kind="demo"):
        """Exactly one credentialed attempt. Returns the verified identity or raises Refused."""
        mt, self.started = self.mt, dt.datetime.now()
        # An emptied terminal does not answer the package until it has an account (observed on build 6380:
        # initialize() without a login ends in "IPC timeout"), so start and sign in are one documented call.
        # The explicit path selects this slot's terminal and no other.
        if not mt.initialize(str(self.folder.exe), login=int(login), password=password, server=server, timeout=90000, portable=True):
            code = mt.last_error()[0]
            if code == mt.RES_E_INTERNAL_FAIL_TIMEOUT:
                raise Refused("timeout")
            raise Refused("bad-credentials" if code == mt.RES_E_AUTH_FAILED else "terminal-unavailable")
        if not self._own_terminal():
            raise Refused("terminal-unavailable")
        if self.folder.command_line_has(password):
            raise Refused("credential-exposed")
        a = check_account(mt, login, server, kind)
        self.account = (int(login), server, zone, kind)
        self.quotes, self.offset, self.unmatched = None, None, False
        self._clock()
        self._prove_investor(self.evidence_wait)
        return {"login": str(a.login), "server": a.server, "currency": a.currency, "type": kind, "access": "investor"}

    def _prove_investor(self, wait=0.0):
        """trade_allowed=False alone is not proof. Also require the terminal's own 'investor mode' journal line."""
        deadline = time.monotonic() + wait
        while True:
            state = journal_access(self.folder.journal(self.started), self.account[0])
            if state == "investor":
                return
            if state == "trading":
                raise Refused("not-read-only")
            if time.monotonic() >= deadline:
                raise Refused("readonly-unproven")
            time.sleep(min(1.0, max(0.02, wait / 20)))

    def _clock(self):
        """Measure the server clock from live quotes. Returns seconds ahead of UTC, or None while unknown."""
        newest = max((int(s.time) for s in self.mt.symbols_get() or ()), default=0)
        last, self.quotes = self.quotes, (newest, time.time())
        if last:
            measured = clock_offset(last, self.quotes)
            self.offset = self.offset if measured is None else measured
        return self.offset

    def deals(self, start, end):
        """Deals in [start, end) UTC. Identity and access are checked before reading and again before returning."""
        if not self.account:
            raise Refused("not-connected")
        mt, (login, server, zone, kind) = self.mt, self.account
        before = check_account(mt, login, server, kind)
        self._prove_investor()
        # Read the whole history: a terminal that has just signed in can answer with too few deals, even none, while
        # it is still loading. Two equal reads that also add up to the balance end the wait. When they never add up
        # (old deals archived by the broker), the member is told, and later reads in this session do not wait again.
        until = max(end, int(time.time())) + 2 * 86400
        rows, count, stable, balanced = None, -1, False, False
        for n in range(25):
            rows = mt.history_deals_get(SINCE, until)
            if rows is None:
                raise Refused("history-unavailable")
            account = check_account(mt, login, server, kind)
            stable = len(rows) == count
            balanced = stable and matches_balance(mt, rows, account)
            if balanced or (stable and self.unmatched):
                break
            count = len(rows)
            time.sleep(self.settle)
        self.unmatched = not balanced
        if not rows and account.balance:
            stable = False  # a balance without any history: not loaded yet, so never "no deals"
        out = convert_deals(mt, rows, start, end, zone)
        after = check_account(mt, login, server, kind)
        if after.currency != before.currency:
            raise Refused("identity-mismatch")
        self._prove_investor()
        offset, now = self._clock(), int(time.time())
        clock = None if offset is None else "ok" if now + offset - to_utc(now + offset, zone) == offset else "mismatch"
        # Open positions are not realized P&L, so their profit is sent apart from the deals.
        totals = {k: money(getattr(after, k, 0.0)) for k in ("balance", "equity", "profit", "credit")}
        return {
            "deals": out,
            "months": month_summary(rows, zone),
            "account": totals,
            "complete": stable,
            "balanced": balanced,
            "clock": clock,
            "offset": offset,
            "login": str(after.login),
            "server": after.server,
            "currency": after.currency,
        }

    def close(self):
        """shutdown() only detaches Python. The slot terminal is then stopped and its account data deleted."""
        self.account = None
        try:
            self.mt.shutdown()
        finally:
            self.folder.reset()
