"""The bridge with an invented MT5 (FIXTURE ONLY). A pass here is not evidence of a broker connection.

    npm run test:market
"""
import logging
import re
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace as NS

from dlow_market.config import Config
from dlow_market.link import Link, Refused
from dlow_market import service as loop
from dlow_market.service import CHUNK, Service
from dlow_market import source
from dlow_market.source import HISTORY, TIMEFRAMES, Problem, Source, clock_offset, find_symbol
from tests.fake_mt5 import STEPS, FakeMT5, opening

logging.disable(logging.CRITICAL)
NOW = 1_797_588_030.0  # an invented moment of the server clock


class Website:
    """Keeps what the bridge sends and asks for history like the real server."""

    watch = None

    def __init__(self):
        self.got, self.want, self.down, self.known, self.rtt = [], [], False, False, 5

    def send(self, body):
        if self.down:
            raise ConnectionError
        self.got.append(body)
        if body.get("hello"):
            self.known = True
        elif not self.known:
            return {"hello": True}
        h = body.get("history")
        if h and h["done"]:
            self.want = [w for w in self.want if w[:2] != [h["symbol"], h["tf"]]]
        return {"ok": True, "want": list(self.want), **({} if self.watch is None else {"watch": self.watch})}


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.folder = Path(self.tmp.name)
        (self.folder / "terminal64.exe").write_bytes(b"")
        self.mt = FakeMT5(self.folder, clock=lambda: self.now)
        self.now = NOW
        self.config = NS(terminal=str(self.folder / "terminal64.exe"), broker_match="Fixture", symbols=[{"symbol": "XAUUSD"}],
                         state=self.folder / "state" / "state.json", interval=0)
        self.source = Source(self.mt, self.config)

    def code(self, run):
        with self.assertRaises(Problem) as e:
            run()
        return e.exception.code


class Safety(Base):
    def test_only_a_read_only_demo_account_of_the_right_broker(self):
        self.source.check()
        for change, code in (
            ({"trade_allowed": True}, "not-read-only"),
            ({"trade_allowed": None}, "not-read-only"),
            ({"trade_mode": 2}, "not-demo"),
            ({"company": "Someone else", "server": "Other-Demo"}, "wrong-broker"),
            ({"login": 0}, "not-connected"),
        ):
            with self.subTest(code=code):
                before = dict(vars(self.mt.account))
                vars(self.mt.account).update(change)
                self.assertEqual(self.code(self.source.check), code)
                vars(self.mt.account).update(before)
        self.mt.terminal.connected = False
        self.assertEqual(self.code(self.source.check), "not-connected")

    def test_another_mt5_on_the_same_computer_is_never_used(self):
        self.source.open()
        self.mt.terminal.path = str(self.folder / "other")
        self.assertEqual(self.code(self.source.open), "wrong-terminal")
        self.assertIn("shutdown", self.mt.calls)

    def test_the_program_has_no_trading_call_and_no_password(self):
        code = "".join(p.read_text(encoding="utf-8") for p in (Path(__file__).parents[1] / "dlow_market").glob("*.py"))
        used = set(re.findall(r"\bmt\.([a-z_]+)\(", code)) | set(re.findall(r"MetaTrader5\.([a-z_]+)\(", code))
        self.assertEqual(used, {"initialize", "shutdown", "last_error", "terminal_info", "account_info", "symbols_get", "symbol_select", "symbol_info", "symbol_info_tick", "copy_rates_from_pos"})
        self.assertNotRegex(code, r"order_send|order_check|\.login\(|password\s*=")

    def test_the_address_must_be_https_and_is_never_sent_in_the_open(self):
        for bad in ("http://example.com", "https://example.com/path", "ftp://example.com", "https://user@example.com", "", "http://127.0.0.1:1"):
            with self.subTest(bad), self.assertRaises(SystemExit):
                Link(bad, "a" * 64)
        Link("https://example.com", "a" * 64)
        with self.assertRaises(SystemExit):
            Link("https://example.com", "short")


class Symbols(unittest.TestCase):
    def test_the_exact_name_one_lookalike_or_a_question(self):
        self.assertEqual(find_symbol({"XAUUSD", "XAUUSD.c"}, "XAUUSD"), "XAUUSD")
        self.assertEqual(find_symbol({"EURUSD", "XAUUSD.pro"}, "XAUUSD"), "XAUUSD.pro")
        self.assertEqual(find_symbol({"GOLD", "GOLDm"}, "XAUUSD", "GOLD"), "GOLD")
        for names, code in (({"XAUUSDm", "XAUUSDc"}, "symbol-ambiguous"), ({"GOLD", "EURUSD"}, "symbol-missing"), ({"XAUUSDEXTRALONGNAME"}, "symbol-missing")):
            with self.assertRaises(Problem) as e:
                find_symbol(names, "XAUUSD")
            self.assertEqual(e.exception.code, code)
        with self.assertRaises(Problem) as e:
            find_symbol({"GOLD", "EURUSD"}, "XAUUSD")
        self.assertIn("GOLD", e.exception.advice)


class Prices(Base):
    def setUp(self):
        super().setUp()
        self.source.open()
        self.source.check()
        self.source.choose()

    def test_candles_are_passed_on_exactly_and_open_on_the_server_clock(self):
        s = self.source.symbols[0]
        for tf in TIMEFRAMES:
            rows = self.source.rows(s, tf, 50)
            self.assertEqual(rows[-1][0], opening(tf, NOW), tf)
            raw = self.mt.copy_rates_from_pos("XAUUSD.x", tf, 0, 50)
            self.assertEqual([[int(r["time"]), r["open"], r["high"], r["low"], r["close"], int(r["tick_volume"])] for r in raw], rows)

    def test_the_first_price_after_a_start_is_not_called_new(self):
        first = self.source.changes(now=0)["XAUUSD"]
        self.assertFalse(first["moved"])
        self.assertEqual(self.source.changes(now=0), {}, "the same price is sent once")
        self.now += 1
        second = self.source.changes(now=1)["XAUUSD"]
        self.assertTrue(second["moved"])
        self.assertEqual([len(second["bars"][tf]) for tf in TIMEFRAMES], [2] * 21)

    def test_the_server_clock_is_measured_only_from_moving_prices(self):
        utc = NOW - 7200
        for i in range(0, 130, 5):
            self.now = NOW + i
            self.source.changes(now=utc + i)
        self.assertEqual(self.source.offset, 7200)
        self.assertIsNone(clock_offset((100, 0), (100, 600)), "a closed market proves nothing")
        self.assertIsNone(clock_offset((100, 0), (160, 600)), "a slow price clock proves nothing")

    def test_the_timeframes_are_those_of_the_real_package(self):
        try:
            import MetaTrader5 as real
        except ImportError:
            self.skipTest("MetaTrader5 is not installed here")
        names = {n[10:] for n in dir(real) if n.startswith("TIMEFRAME_")}
        self.assertEqual(names, set(TIMEFRAMES))
        frames = Source(real, self.config).frames
        self.assertEqual((frames["M2"], frames["M20"], frames["H1"], frames["H12"], frames["D1"], frames["W1"], frames["MN1"]), (2, 20, 16385, 16396, 16408, 32769, 49153))

    def test_open_charts_get_every_price_and_the_others_once_a_second(self):
        clock = [100.0]
        original, source.time = source.time, NS(monotonic=lambda: clock[0], time=lambda: 0.0)
        self.addCleanup(setattr, source, "time", original)
        watch = {("XAUUSD", "M2"), ("XAUUSD", "H12"), ("EURUSD", "M1")}
        look = lambda: self.source.changes(now=0, watch=watch).get("XAUUSD")
        self.assertEqual(set(look()["bars"]), set(TIMEFRAMES), "everything at the start")
        self.now, clock[0] = self.now + 1, clock[0] + 0.3
        second = look()
        self.assertEqual((set(second["bars"]), second["moved"]), ({"M2", "H12"}, True))
        self.assertIsNone(look(), "nothing new")
        clock[0] += 0.8  # the price rests, but the other timeframes have not seen the last one yet
        third = look()
        self.assertEqual((set(third["bars"]), third["moved"]), (set(TIMEFRAMES), False))
        self.assertEqual(third["bars"]["H3"][-1][4], third["tick"][1], "the last price of the burst is in every timeframe")
        self.assertIsNone(look())

    def test_history_continues_or_replaces(self):
        rows, replace = self.source.history("XAUUSD", "M1", 0)
        self.assertEqual((len(rows), replace), (HISTORY, True))
        rows, replace = self.source.history("XAUUSD", "M1", opening("M1", NOW) - 600)
        self.assertEqual((len(rows), replace), (11, False))


class Loop(Base):
    def setUp(self):
        super().setUp()
        self.web = Website()
        self.service = Service(self.source, self.web, self.config, sleep=lambda s: None)

    def again(self):
        self.service.sent = 0
        return self.service.step()

    def quick(self):
        self.addCleanup(setattr, loop, "AGAIN", loop.AGAIN)
        loop.AGAIN = 0

    def test_a_short_history_is_read_twice_because_mt5_may_still_be_loading(self):
        self.quick()
        real, size = self.mt.copy_rates_from_pos, [40]
        self.mt.copy_rates_from_pos = lambda n, tf, a, b: real(n, tf, a, min(b, size[0]))
        self.web.want = [["XAUUSD", "H3", 0]]
        self.service.step()
        size[0] = 90
        self.again()
        self.assertFalse([b for b in self.web.got if b.get("history")], "40, then 90 candles: not complete yet")
        self.again()
        self.assertEqual([len(b["history"]["rows"]) for b in self.web.got if b.get("history")], [90])

    def test_every_timeframe_reaches_the_website(self):
        self.quick()
        self.web.want = [["XAUUSD", tf, 0] for tf in TIMEFRAMES]
        for _ in range(60):
            self.again()
        self.assertEqual({b["history"]["tf"] for b in self.web.got if b.get("history")}, set(TIMEFRAMES))
        self.assertEqual(self.web.got[0]["hello"]["timeframes"], list(TIMEFRAMES))

    def test_a_price_that_waited_keeps_the_timeframes_read_with_it(self):
        self.web.watch = [["XAUUSD", "M3"]]
        self.service.step()
        self.web.down = True
        for _ in range(3):
            self.now += 1
            with self.assertRaises(ConnectionError):
                self.service.step()
        self.web.down = False
        self.again()
        self.assertEqual(set(self.web.got[-1]["prices"]["XAUUSD"]["bars"]), set(TIMEFRAMES))

    def test_it_introduces_itself_then_sends_prices(self):
        self.service.step()
        self.assertEqual(self.web.got[0]["hello"]["symbols"][0]["broker"], "XAUUSD.x")
        self.assertTrue(self.web.got[0]["hello"]["source"]["fixture"], "test data says that it is test data")
        self.again()
        self.assertIn("XAUUSD", self.web.got[-1]["prices"])
        self.assertFalse(any(k in str(self.web.got) for k in ("login", "password")))

    def test_history_goes_in_parts_and_every_series_gets_its_turn(self):
        self.web.want = [["XAUUSD", tf, 0] for tf in ("M1", "H1")]
        for _ in range(6):
            self.again()
        parts = [b["history"] for b in self.web.got if b.get("history")]
        m1 = [p for p in parts if p["tf"] == "M1"]
        self.assertEqual([len(p["rows"]) for p in m1], [CHUNK] * (HISTORY // CHUNK))
        self.assertEqual([p["replace"] for p in m1], [True] + [False] * (len(m1) - 1))
        self.assertEqual([p["done"] for p in m1], [False] * (len(m1) - 1) + [True])
        self.assertIn("H1", {p["tf"] for p in parts})

    def test_an_empty_series_does_not_block_the_others(self):
        real = self.mt.copy_rates_from_pos
        self.mt.copy_rates_from_pos = lambda n, tf, a, b: None if tf == "MN1" else real(n, tf, a, b)
        self.web.want = [["XAUUSD", tf, 0] for tf in ("MN1", "W1")]
        self.quick()
        for _ in range(4):
            self.again()
        self.assertEqual({b["history"]["tf"] for b in self.web.got if b.get("history")}, {"W1"})

    def test_after_an_outage_only_the_newest_price_waits(self):
        self.service.step()
        self.again()
        self.web.down = True
        for i in range(5):
            self.now += 1
            with self.assertRaises(ConnectionError):
                self.service.step()
        self.web.down = False
        before = len(self.web.got)
        self.again()
        self.assertEqual(len(self.web.got), before + 1)
        sent = self.web.got[-1]["prices"]["XAUUSD"]
        self.assertEqual(sent["tick"][0], int(self.now * 1000))
        self.assertTrue(sent["moved"])

    def test_a_restarted_website_is_greeted_again(self):
        self.service.step()
        self.web.known = False
        self.now += 1
        self.service.step()
        self.again()
        self.assertIn("hello", self.web.got[-1])
        self.again()
        self.assertIn("XAUUSD", self.web.got[-1]["prices"], "the price that was not accepted is sent again")

    def test_no_price_leaves_when_the_account_is_not_allowed(self):
        self.service.step()
        self.mt.account.trade_allowed = True
        self.service.checked = -100
        self.now += 1
        self.again()
        self.assertEqual((self.web.got[-1]["connected"], self.web.got[-1]["problem"]), (False, "not-read-only"))
        self.assertFalse(self.web.got[-1].get("prices"))

    def test_losing_the_broker_is_told_and_heals(self):
        self.service.step()
        self.mt.terminal.connected = False
        self.service.checked = -100
        self.again()
        self.assertEqual(self.web.got[-1]["problem"], "not-connected")
        self.mt.terminal.connected = True
        self.service.checked = -100
        self.now += 1
        self.again()
        self.assertEqual(self.web.got[-1]["problem"], "")
        self.assertIn("XAUUSD", self.web.got[-1]["prices"])

    def test_the_measured_clock_is_kept_for_the_next_start(self):
        self.source.offset = 10800
        self.service.save()
        other = Source(self.mt, self.config)
        Service(other, self.web, self.config)
        self.assertEqual(other.offset, 10800)

    def test_a_second_bridge_stops_the_first(self):
        def refuse(body):
            raise Refused("replaced")

        self.web.send = refuse
        with self.assertRaises(SystemExit):
            self.service.run()


class Settings(unittest.TestCase):
    def test_the_example_is_valid_and_holds_no_secret(self):
        c = Config(Path(__file__).parents[1] / "config.example.json")
        self.assertEqual((c.broker_match, c.symbols[0]["symbol"], c.site), ("Lirunex", "XAUUSD", ""))
        self.assertNotRegex(c.root.joinpath("config.example.json").read_text(), r"password|login|secret")


if __name__ == "__main__":
    unittest.main()
