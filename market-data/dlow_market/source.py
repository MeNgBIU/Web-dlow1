"""Reads prices and candles from the dedicated MT5 terminal with MetaQuotes' own Python package.

Only functions that read are used: initialize, terminal_info, account_info, symbols_get, symbol_select (adds a symbol to
Market Watch), symbol_info, symbol_info_tick and copy_rates_from_pos. A test checks that nothing else is ever called.
"""
import math
import os
import re
import time

# All timeframes of MT5. Each is read from MT5 itself (mt5.TIMEFRAME_M2 and so on); none is calculated from another one.
TIMEFRAMES = ("M1", "M2", "M3", "M4", "M5", "M6", "M10", "M12", "M15", "M20", "M30",
              "H1", "H2", "H3", "H4", "H6", "H8", "H12", "D1", "W1", "MN1")
REST = 1.0  # seconds between two readings of the timeframes that nobody is looking at
HISTORY = 5000  # bars of each timeframe, as far as the broker has them


class Problem(Exception):
    """A short code the website can show, and advice for the person at the VPS."""

    def __init__(self, code, advice=""):
        super().__init__(code)
        self.code, self.advice = code, advice


def find_symbol(names, wanted, exact=""):
    """The broker's own name of an instrument. It is never replaced silently by a similar one."""
    if exact:
        if exact not in names:
            raise Problem("symbol-missing", f'This broker has no symbol "{exact}".')
        return exact
    if wanted in names:
        return wanted
    like = sorted(n for n in names if re.fullmatch(r"[#.]?" + re.escape(wanted) + r"[A-Za-z0-9._#+\-]{0,8}", n, re.IGNORECASE))
    if len(like) == 1:
        return like[0]
    if like:
        raise Problem("symbol-ambiguous", f'Several symbols look like {wanted}: {", ".join(like[:12])}. Write the right one as "broker_symbol" in config.json.')
    gold = sorted(n for n in names if wanted.startswith("XAU") and re.search("gold|xau", n, re.IGNORECASE))
    hint = f' Names with gold: {", ".join(gold[:12])}. Write the right one as "broker_symbol" in config.json.' if gold else ""
    raise Problem("symbol-missing", f"This broker has no symbol that looks like {wanted}.{hint}")


def clock_offset(first, second):
    """Seconds the server clock is ahead of UTC, from two (newest price time, real UTC time) readings, or None.

    Only a price clock that runs in step with real time counts: a closed market proves nothing.
    """
    (quote1, real1), (quote2, real2) = first, second
    if quote2 <= quote1 or abs((quote2 - quote1) - (real2 - real1)) > 5:
        return None
    offset = round((quote2 - real2) / 1800) * 1800
    return offset if abs(quote2 - real2 - offset) <= 60 and -12 * 3600 <= offset <= 14 * 3600 else None


class Source:
    def __init__(self, mt, config):
        self.mt, self.config = mt, config
        self.frames = {tf: getattr(mt, "TIMEFRAME_" + tf) for tf in TIMEFRAMES}
        self.symbols = []
        self.last = {}  # symbol -> (time_msc, bid, ask) that was read last
        self.full = {}  # symbol -> when all its timeframes were read last
        self.owed = set()  # symbols whose unwatched timeframes have not seen the newest price yet
        self.first = {}  # symbol -> first price with a moving clock, to measure the server clock
        self.offset = None
        self.account = None

    # ---------- connection ----------
    def open(self):
        """Connects to the one dedicated terminal. It starts that terminal when it is not running."""
        path = self.config.terminal
        if not os.path.isfile(path):
            raise Problem("terminal-unavailable", f"Not found: {path}")
        if not self.mt.initialize(path, portable=True, timeout=60000):
            code = (self.mt.last_error() or (0,))[0]
            raise Problem("terminal-unavailable", f"MT5 did not answer (code {code}). Open the terminal with SIGN-IN.cmd and check that the account is signed in.")
        t = self.mt.terminal_info()
        # Another MT5 on this VPS (the P&L slots, your own charts or EAs) must never be used by mistake.
        if not t or os.path.normcase(os.path.realpath(t.path)) != os.path.normcase(os.path.realpath(os.path.dirname(path))):
            self.mt.shutdown()
            raise Problem("wrong-terminal", "The MT5 that answered is not the dedicated market data terminal.")

    def check(self):
        """Connected to the right broker, a demo account, and trading switched off (investor password)."""
        t, a = self.mt.terminal_info(), self.mt.account_info()
        if not t:
            raise Problem("terminal-unavailable", "MT5 was closed.")
        if not a or not a.login:
            raise Problem("not-connected", "No account is signed in. Use SIGN-IN.cmd.")
        if not t.connected:
            raise Problem("not-connected", "MT5 has no connection to the broker.")
        if a.trade_mode != self.mt.ACCOUNT_TRADE_MODE_DEMO:
            raise Problem("not-demo", "This is not a demo account. Sign in with a demo account.")
        if a.trade_allowed is not False:
            raise Problem("not-read-only", "This sign-in can trade. Sign in again with the INVESTOR (read-only) password.")
        match = self.config.broker_match
        if match.lower() not in f"{a.company} {a.server}".lower():
            raise Problem("wrong-broker", f'The account is at "{a.company}", server "{a.server}". Expected: {match}.')
        self.account = a
        return a

    def choose(self):
        """Finds the configured symbols and adds them to Market Watch of this terminal."""
        names = {s.name for s in self.mt.symbols_get() or ()}
        if not names:
            raise Problem("not-connected", "The broker's symbol list is still empty.")
        out = []
        for want in self.config.symbols:
            name = find_symbol(names, want["symbol"], want.get("broker_symbol", ""))
            if not self.mt.symbol_select(name, True):
                raise Problem("symbol-missing", f'MT5 cannot add "{name}" to Market Watch.')
            i = self.mt.symbol_info(name)
            if not i or not i.point:
                raise Problem("symbol-missing", f'MT5 gives no details for "{name}".')
            out.append({
                "symbol": want["symbol"],
                "broker": name,
                "digits": int(i.digits),
                "point": float(i.point),
                "description": str(i.description or "")[:80],
                "basis": "last" if i.chart_mode == getattr(self.mt, "SYMBOL_CHART_MODE_LAST", 1) else "bid",
            })
        self.symbols = out
        return out

    def about(self):
        a = self.account
        fixture = bool(getattr(self.mt, "FIXTURE", False))
        return {"source": {"broker": str(a.company)[:80], "server": str(a.server)[:80], "type": "demo", "fixture": fixture}, "symbols": self.symbols, "timeframes": list(TIMEFRAMES)}

    # ---------- prices ----------
    def rows(self, symbol, tf, count):
        """The newest candles exactly as the broker's server has them: [time, open, high, low, close, tick volume]."""
        data = self.mt.copy_rates_from_pos(symbol["broker"], self.frames[tf], 0, count)
        if data is None:
            return []
        d = symbol["digits"]
        return [
            [int(r["time"])] + [round(float(r[k]), d) for k in ("open", "high", "low", "close")] + [int(r["tick_volume"])]
            for r in data
            if all(math.isfinite(float(r[k])) and float(r[k]) > 0 for k in ("open", "high", "low", "close"))
        ]

    def changes(self, now=None, watch=None):
        """Symbols whose price changed since the last look, with the running and the previous bar of the timeframes.

        `watch`: the (symbol, timeframe) charts that are open now. They get every price at once; the other timeframes follow
        once a second, so 21 timeframes do not cost more than nine did. None: the website does not say it, so read all.
        """
        out, clock = {}, time.monotonic()
        for s in self.symbols:
            key = s["symbol"]
            t = self.mt.symbol_info_tick(s["broker"])
            if not t or not t.time_msc or t.bid <= 0 or t.ask <= 0:
                continue
            tick = (int(t.time_msc), round(float(t.bid), s["digits"]), round(float(t.ask), s["digits"]))
            before = self.last.get(key)
            rest = watch is None or before is None or clock - self.full.get(key, -REST) >= REST
            if tick == before and not (rest and key in self.owed):
                continue
            self.last[key] = tick
            # The first reading after a start can be days old (a weekend), so it does not count as a new price.
            moved = before is not None and tick[0] > before[0]
            if moved:
                self.measure(key, tick[0] / 1000, time.time() if now is None else now)
            if rest:
                self.full[key] = clock
                self.owed.discard(key)
            else:
                self.owed.add(key)
            bars = {tf: self.rows(s, tf, 2) for tf in TIMEFRAMES if rest or (key, tf) in watch}
            out[key] = {"tick": list(tick), "moved": moved, "bars": {tf: r for tf, r in bars.items() if r}}
        return out

    def measure(self, key, quote, real):
        first = self.first.get(key)
        if not first or real - first[1] > 900 or quote < first[0]:
            self.first[key] = (quote, real)
        elif real - first[1] >= 60:
            found = clock_offset(first, (quote, real))
            if found is not None:
                self.offset = found
            self.first[key] = (quote, real)

    def history(self, key, tf, since):
        """Candles from a moment on, or all there are. `replace`: the website's older candles would leave a hole."""
        s = next(x for x in self.symbols if x["symbol"] == key)
        rows = self.rows(s, tf, HISTORY)
        if not rows:
            return [], False
        if rows[0][0] <= since:
            return [r for r in rows if r[0] >= since], False
        return rows, True
