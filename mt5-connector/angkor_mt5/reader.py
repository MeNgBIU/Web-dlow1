"""One read-only MT5 session in one slot. Uses the official MetaTrader5 package (or the simulator)."""
import datetime as dt
import os
import time

from .policy import Refused, check_account, convert_deals, journal_access


class Reader:
    def __init__(self, mt, folder, evidence_wait=60.0, settle=0.6):
        self.mt, self.folder = mt, folder
        self.evidence_wait, self.settle = evidence_wait, settle
        self.account = None
        self.started = None

    def _own_terminal(self):
        """The package must be attached to this slot's terminal, never to another one on the machine."""
        t = self.mt.terminal_info()
        if not t:
            return False
        if os.path.normcase(os.path.realpath(t.path)) != os.path.normcase(os.path.realpath(self.folder.path)):
            raise Refused("wrong-terminal")
        return True

    def login(self, login, server, password, zone):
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
        a = check_account(mt, login, server)
        self.account = (int(login), server, zone)
        self._prove_investor(self.evidence_wait)
        return {"login": str(a.login), "server": a.server, "currency": a.currency, "demo": True, "access": "investor"}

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

    def deals(self, start, end):
        """Deals in [start, end) UTC. Identity and access are checked before reading and again before returning."""
        if not self.account:
            raise Refused("not-connected")
        mt, (login, server, zone) = self.mt, self.account
        before = check_account(mt, login, server)
        self._prove_investor()
        # Widen by a day: the request is in server time, the exact cut happens after conversion to UTC.
        rows, count, stable = None, -1, False
        for _ in range(12):
            rows = mt.history_deals_get(start - 86400, end + 86400)
            if rows is None:
                raise Refused("history-unavailable")
            if len(rows) == count:
                stable = True  # two equal reads in a row: the terminal has finished loading history
                break
            count = len(rows)
            time.sleep(self.settle)
        out = convert_deals(mt, rows, start, end, zone)
        after = check_account(mt, login, server)
        if after.currency != before.currency:
            raise Refused("identity-mismatch")
        self._prove_investor()
        return {"deals": out, "complete": stable, "login": str(after.login), "server": after.server, "currency": after.currency}

    def close(self):
        """shutdown() only detaches Python. The slot terminal is then stopped and its account data deleted."""
        self.account = None
        try:
            self.mt.shutdown()
        finally:
            self.folder.reset()
