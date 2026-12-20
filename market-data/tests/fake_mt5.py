"""FIXTURE ONLY: stands in for the MetaTrader5 package in automatic tests. The prices are invented and repeatable.

It has only the functions that read. Asking for anything else, for example order_send, fails the test at once.
"""
import calendar
import math
import time
from types import SimpleNamespace as NS

import numpy as np

STEPS = {"M1": 60, "M2": 120, "M3": 180, "M4": 240, "M5": 300, "M6": 360, "M10": 600, "M12": 720, "M15": 900, "M20": 1200, "M30": 1800,
         "H1": 3600, "H2": 7200, "H3": 10800, "H4": 14400, "H6": 21600, "H8": 28800, "H12": 43200, "D1": 86400, "W1": 604800, "MN1": 2592000}
ROW = np.dtype([("time", "i8"), ("open", "f8"), ("high", "f8"), ("low", "f8"), ("close", "f8"), ("tick_volume", "u8"), ("spread", "i4"), ("real_volume", "u8")])


def price_at(t):
    return round(1000 + 12 * math.sin(t / 5400) + 5 * math.sin(t / 700) + 1.5 * math.sin(t / 61), 2)


def opening(tf, t):
    if tf == "MN1":
        d = time.gmtime(t)
        return calendar.timegm((d.tm_year, d.tm_mon, 1, 0, 0, 0))
    if tf == "W1":
        return int((t - 259200) // 604800 * 604800 + 259200)
    return int(t // STEPS[tf] * STEPS[tf])


class FakeMT5:
    FIXTURE = True
    ACCOUNT_TRADE_MODE_DEMO, ACCOUNT_TRADE_MODE_REAL = 0, 2
    SYMBOL_CHART_MODE_BID, SYMBOL_CHART_MODE_LAST = 0, 1

    def __init__(self, folder, names=("EURUSD.x", "XAUUSD.x"), clock=None):
        self.folder, self.names = str(folder), list(names)
        self.clock = clock or (lambda: time.time() + 7200)  # a server clock two hours ahead of UTC
        self.calls = []
        self.terminal = NS(path=self.folder, connected=True)
        self.account = NS(login=1, company="Fixture Broker", server="Fixture-Demo", trade_mode=0, trade_allowed=False)
        self.starts = True
        self.frozen = None  # a moment at which prices stopped
        self.selected = set()
        for i, tf in enumerate(STEPS):
            setattr(self, "TIMEFRAME_" + tf, tf)

    def __getattr__(self, name):
        raise AssertionError(f"the bridge used mt5.{name}, which is not on the list of reading functions")

    def now(self):
        return self.frozen if self.frozen is not None else self.clock()

    def _log(self, name):
        self.calls.append(name)

    def initialize(self, path, portable=False, timeout=0):
        self._log("initialize")
        assert portable is True, "the terminal must use its own folder"
        return self.starts

    def last_error(self):
        return (-10005, "IPC timeout")

    def shutdown(self):
        self._log("shutdown")

    def terminal_info(self):
        return self.terminal

    def account_info(self):
        return self.account

    def symbols_get(self):
        return tuple(NS(name=n) for n in self.names)

    def symbol_select(self, name, on):
        self.selected.add(name)
        return name in self.names

    def symbol_info(self, name):
        return NS(digits=2, point=0.01, description="Fixture " + name, chart_mode=0)

    def symbol_info_tick(self, name):
        t = math.floor(self.now() * 4) / 4  # a new price four times a second
        bid = price_at(t)
        return NS(time=int(t), time_msc=int(t * 1000), bid=bid, ask=round(bid + 0.2, 2))

    def copy_rates_from_pos(self, name, tf, start, count):
        now = math.floor(self.now() * 4) / 4
        out, t = [], opening(tf, now)
        while len(out) < count and t > 0:
            end = min(t + STEPS[tf] - 1, now)
            p = [price_at(t + (end - t) * i / 12) for i in range(13)]
            out.append((t, p[0], max(p), min(p), p[-1], 1 + int((end - t) / 2), 20, 0))
            t = opening(tf, t - 1)
        return np.array(out[::-1], dtype=ROW)


if __name__ == "__main__":
    # A running fixture bridge for tests and for looking at the screens: python fake_mt5.py <port> <secret file>
    import logging
    import sys
    import tempfile
    from pathlib import Path

    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from dlow_market.link import Link
    from dlow_market.service import Service
    from dlow_market.source import Source

    logging.basicConfig(level=logging.INFO, stream=sys.stdout, format="%(message)s")
    with tempfile.TemporaryDirectory() as folder:
        terminal = Path(folder) / "terminal64.exe"
        terminal.write_bytes(b"")
        config = NS(terminal=str(terminal), broker_match="Fixture", symbols=[{"symbol": "XAUUSD"}, {"symbol": "EURUSD"}], state=Path(folder) / "state" / "s.json", interval=0.1)
        link = Link(f"http://127.0.0.1:{sys.argv[1]}", Path(sys.argv[2]).read_text().strip(), local=True)
        Service(Source(FakeMT5(folder), config), link, config).run()
