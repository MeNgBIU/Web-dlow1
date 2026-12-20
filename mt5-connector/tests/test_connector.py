"""Connector tests. Everything here is SIMULATED with synthetic accounts: no broker, no real terminal."""
import datetime as dt
import decimal
import json
import re
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace as NS
from unittest import mock

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE))

from angkor_mt5 import policy, sealed  # noqa: E402
from angkor_mt5.config import Config  # noqa: E402
from angkor_mt5.files import MARKER, SlotFolder, clean_all  # noqa: E402
from angkor_mt5.reader import Reader  # noqa: E402
from angkor_mt5.relay import Relay  # noqa: E402
from angkor_mt5.service import Service  # noqa: E402
from angkor_mt5.simulator import A, B, R, SimulatedMT5  # noqa: E402


def utc(text):
    return int(dt.datetime.fromisoformat(text + "+00:00").timestamp())


DEC = (utc("2026-11-30T17:00:00"), utc("2026-12-31T17:00:00"))
NOV = (utc("2026-10-31T17:00:00"), utc("2026-11-30T17:00:00"))


class SlotCase(unittest.TestCase):
    """Every test gets its own slot folder and its own simulated terminal."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        (self.root / "slot-1").mkdir()
        (self.root / "slot-1" / MARKER).write_text("test")
        self.folder = SlotFolder(self.root / "slot-1", self.root)
        self.mt = SimulatedMT5(self.folder)
        self.reader = Reader(self.mt, self.folder, evidence_wait=0.1, settle=0)

    def tearDown(self):
        self.tmp.cleanup()

    def refuses(self, code, fn, *args):
        with self.assertRaises(policy.Refused) as e:
            fn(*args)
        self.assertEqual(e.exception.code, code)
        self.assertIn(code, policy.CODES)

    def login(self, login=5550001, server=A, password="sim-investor-A", zone="NY+7"):
        return self.reader.login(login, server, password, zone)


class Sessions(SlotCase):
    def test_login_and_exact_deals(self):
        who = self.login()
        self.assertEqual((who["login"], who["server"], who["currency"], who["access"]), ("5550001", A, "USD", "investor"))
        r = self.reader.deals(*DEC)
        self.assertTrue(r["complete"])
        self.assertEqual([d["ticket"] for d in r["deals"]], ["1001", "1002", "1003"])  # duplicate removed
        first = r["deals"][0]
        self.assertEqual((first["profit"], first["commission"], first["swap"], first["fee"]), ("12.5", "-0.5", "-0.2", "-0.05"))
        trades = [d for d in r["deals"] if d["type"] in ("DEAL_TYPE_BUY", "DEAL_TYPE_SELL")]
        total = sum(decimal.Decimal(d[k]) for d in trades for k in ("profit", "commission", "swap", "fee"))
        self.assertEqual(total, decimal.Decimal("9.75"))

    def test_cambodia_midnight_after_server_time_conversion(self):
        self.login()
        times = [d["time"] for d in self.reader.deals(*NOV)["deals"]]
        self.assertEqual(times, [utc("2026-11-10T16:59:59"), utc("2026-11-10T17:00:00")])

    def test_partial_closes_carry_their_share_of_the_opening_cost(self):
        self.login(5550010, A, "sim-partial")
        r = self.reader.deals(*DEC)
        share = {d["ticket"]: decimal.Decimal(d["open_cost"]) for d in r["deals"]}
        self.assertEqual(share, {"2002": decimal.Decimal("-0.25"), "2003": decimal.Decimal("-0.75"), "2004": 0})
        self.assertEqual({d["position"] for d in r["deals"][:2]}, {"2001"})
        self.assertEqual(r["account"], {"balance": "1009.4", "equity": "1005.15", "profit": "-4.25", "credit": "0.0"})
        self.assertEqual({k: (n, decimal.Decimal(v)) for k, (n, v) in r["months"].items()}, {"2026-11": (1, -1), "2026-12": (3, decimal.Decimal("1010.4"))})

    def test_reversal_closes_the_old_side_only(self):
        deal = lambda t, entry, volume, cost, position=9: NS(ticket=t, time=t, type=0, entry=entry, volume=volume, position_id=position, profit=0.0, commission=cost, swap=0.0, fee=0.0)
        share = policy.opening_costs(self.mt, [deal(1, 0, 1.0, -2.0), deal(2, 2, 3.0, -6.0), deal(3, 1, 2.0, -4.0), deal(4, 1, 1.0, -1.0, 0)])
        self.assertEqual(share, {2: -2, 3: 0})

    def test_month_summary_matches_what_the_website_stores(self):
        self.login()
        months = self.reader.deals(*DEC)["months"]  # the whole history, not only December; the duplicate counts once
        self.assertEqual({k: n for k, (n, _) in months.items()}, {"2026-10": 1, "2026-11": 2, "2026-12": 3})
        self.assertEqual(decimal.Decimal(months["2026-12"][1]), decimal.Decimal("509.75"))

    def test_missing_fee_is_reported_as_missing(self):
        self.login(5550002, B, "sim-investor-C", "UTC")
        r = self.reader.deals(*DEC)
        self.assertEqual(r["currency"], "USC")
        self.assertIsNone(r["deals"][0]["fee"])

    def test_refused_logins(self):
        for code, args in [
            ("bad-credentials", (5550001, A, "wrong")),
            ("bad-credentials", (5550001, "Unknown-Demo", "sim-investor-A")),
            ("not-read-only", (5550001, A, "sim-master-A")),
            ("not-demo", (5550003, A, "sim-real")),
            ("identity-mismatch", (5550004, A, "sim-mismatch")),
            ("readonly-unproven", (5550005, A, "sim-unproven")),
        ]:
            self.reader.close()
            self.refuses(code, self.login, *args)

    def test_real_money_account_only_on_a_server_marked_real(self):
        who = self.reader.login(5550001, R, "sim-investor-R", "UTC", "real")
        self.assertEqual((who["type"], who["access"]), ("real", "investor"))
        self.assertEqual([d["ticket"] for d in self.reader.deals(*DEC)["deals"]], ["1001"])
        for code, login, password, kind in [
            ("not-demo", 5550001, "sim-investor-R", "demo"),
            ("not-real", 5550002, "sim-demo-on-real", "real"),
            ("not-real", 5550003, "sim-contest", "real"),
            ("not-demo", 5550003, "sim-contest", "demo"),
            ("not-read-only", 5550001, "sim-master-R", "real"),
            ("readonly-unproven", 5550004, "sim-unproven-real", "real"),
        ]:
            self.reader.close()
            self.refuses(code, self.reader.login, login, R, password, "UTC", kind)

    def test_history_error_and_changed_permissions(self):
        self.login(5550006, A, "sim-nohistory")
        self.refuses("history-unavailable", self.reader.deals, *DEC)
        self.reader.close()
        self.login(5550008, A, "sim-changes")
        self.refuses("not-read-only", self._twice)

    def _twice(self):
        self.reader.deals(*DEC)
        self.reader.deals(*DEC)

    def test_history_still_loading_is_not_an_empty_month(self):
        self.login(5550009, A, "sim-loading")  # the first answers after the sign-in are empty
        r = self.reader.deals(*DEC)
        self.assertEqual([d["ticket"] for d in r["deals"]], ["1001", "1002", "1003"])
        self.assertEqual((r["complete"], r["balanced"]), (True, True))

    def test_balance_without_any_history_is_incomplete(self):
        self.login()
        self.mt.history_deals_get = lambda start, end: ()
        r = self.reader.deals(*DEC)
        self.assertEqual((r["deals"], r["complete"], r["balanced"]), ([], False, False))

    def test_archived_history_is_flagged_and_waited_for_once(self):
        self.login(5550009, B, "sim-archived", "UTC")
        r = self.reader.deals(*DEC)
        self.assertEqual((r["complete"], r["balanced"], len(r["deals"])), (True, False, 4))
        reads = self.mt.reads
        self.reader.deals(*DEC)
        self.assertEqual(self.mt.reads - reads, 2)

    def test_balance_check_covers_costs_duplicates_credit_and_missing_fees(self):
        def deal(ticket, kind, profit, **more):
            return NS(ticket=ticket, type=kind, profit=profit, commission=0.0, swap=0.0, **more)

        rows = [deal(1, 2, 100.0, fee=0.0), deal(2, 1, 0.1), deal(2, 1, 0.1), deal(3, 1, 0.2, fee=-0.05), deal(4, 3, 50.0, fee=0.0)]
        match = lambda balance: policy.matches_balance(self.mt, rows, NS(balance=balance, currency_digits=2))  # noqa: E731
        self.assertTrue(match(100.25))
        for wrong in (100.24, 100.26, 100.35, 150.25):
            self.assertFalse(match(wrong))

    def test_server_clock_is_measured_from_moving_quotes_only(self):
        now = 1_800_000_000
        self.assertEqual(policy.clock_offset((now + 7200 - 5, now), (now + 7260 - 3, now + 60)), 7200)
        self.assertEqual(policy.clock_offset((now - 5, now), (now + 55, now + 60)), 0)
        self.assertIsNone(policy.clock_offset((now, now), (now, now + 60)))  # market closed
        self.assertIsNone(policy.clock_offset((0, now), (now + 7200, now + 60)))  # first quote after a pause
        self.assertIsNone(policy.clock_offset((now + 600, now), (now + 660, now + 60)))  # delayed feed

    def test_wrong_server_timezone_is_reported(self):
        for zone, expected in [("UTC", "ok"), ("UTC+3", "mismatch")]:
            self.login(5550001, B, "sim-investor-B", zone)
            self.reader.quotes = (self.reader.quotes[0] - 60, self.reader.quotes[1] - 60)  # one minute has passed
            self.assertEqual(self.reader.deals(*DEC)["clock"], expected)
            self.reader.close()
        self.mt.quotes = False
        self.login(5550001, B, "sim-investor-B", "UTC+3")
        self.assertIsNone(self.reader.deals(*DEC)["clock"])

    def test_close_forgets_the_account(self):
        self.login()
        self.assertTrue((self.folder.path / "config" / "accounts.dat").exists())
        self.reader.close()
        self.assertEqual(self.folder.leftovers(), [])
        self.assertIn("KeepPrivate=0", (self.folder.path / "config" / "common.ini").read_bytes().decode("utf-16"))
        self.refuses("not-connected", self.reader.deals, *DEC)

    def test_never_reads_another_terminal(self):
        real = self.mt.terminal_info
        self.mt.terminal_info = lambda: NS(connected=True, path=r"C:\Program Files\MetaTrader 5", data_path="x")
        self.refuses("wrong-terminal", self.login)
        self.assertEqual(self.mt.path, str(self.folder.exe))  # the sign-in named this slot's own terminal
        self.mt.terminal_info = real


class Guards(SlotCase):
    def test_slot_folder_must_be_a_connector_slot(self):
        (self.root / "other").mkdir()
        with self.assertRaises(SystemExit):
            SlotFolder(self.root / "other", self.root)
        with self.assertRaises(SystemExit):
            SlotFolder(r"C:\Program Files\MetaTrader 5", self.root)

    def test_one_process_per_slot(self):
        self.folder.lock()
        self.folder.lock()  # the holder may ask again
        self.refuses("slot-dirty", SlotFolder(self.root / "slot-1", self.root).lock)
        self.folder.unlock()

    def test_clean_empties_free_slots_and_names_a_slot_still_in_use(self):
        config = NS(root=self.root, slots=[{"id": "slot-1", "path": str(self.folder.path)}])
        (self.folder.path / "logs").mkdir(exist_ok=True)
        (self.folder.path / "config").mkdir(exist_ok=True)
        (self.folder.path / "config" / "accounts.dat").write_bytes(b"x")
        self.folder.lock()
        self.assertEqual(clean_all(config, wait=0), ["slot-1"])
        self.assertIn("logs", self.folder.leftovers())
        self.folder.unlock()
        self.assertEqual(clean_all(config, wait=0), [])
        self.assertEqual(self.folder.leftovers(), [])

    def test_journal_evidence(self):
        on = "x\tNetwork\t'77': trading has been enabled - hedging mode"
        off = "x\tNetwork\t'77': trading has been disabled - investor mode"
        self.assertEqual(policy.journal_access([on, off], 77), "investor")
        self.assertEqual(policy.journal_access([off, on], 77), "trading")
        self.assertIsNone(policy.journal_access([off], 7))
        self.assertIsNone(policy.journal_access(["x\tTrade\t'77': one click trading has been enabled"], 77))

    def test_time_zones(self):
        noon = utc("2026-07-01T12:00:00")
        self.assertEqual(policy.to_utc(noon, "UTC"), noon)
        self.assertEqual(policy.to_utc(noon, "UTC+3"), noon - 3 * 3600)
        self.assertEqual(policy.to_utc(noon, "NY+7"), noon - 3 * 3600)  # summer
        winter = utc("2026-12-01T12:00:00")
        self.assertEqual(policy.to_utc(winter, "NY+7"), winter - 2 * 3600)
        self.assertEqual(policy.to_utc(winter, "Europe/Athens"), winter - 2 * 3600)

    def test_money_is_exact(self):
        self.assertEqual(policy.money(0.1 + 0.2), "0.30000000000000004")  # nothing is rounded silently
        self.assertEqual(policy.money(-0.05), "-0.05")
        self.refuses("history-unavailable", policy.money, float("nan"))

    def test_sealed_password(self):
        box = sealed.Box()
        text = sealed.seal(box.public, "lease-1", "sim-investor-A")
        self.assertNotIn("sim-investor-A", text)
        self.assertEqual(box.open(text, "lease-1"), "sim-investor-A")
        self.refuses("sealed-invalid", box.open, text, "lease-1")  # one use only
        other = sealed.Box()
        self.refuses("sealed-invalid", other.open, sealed.seal(other.public, "lease-1", "x"), "lease-2")

    def test_relay_needs_https(self):
        for site, mode in [("http://example.test", "live"), ("http://127.0.0.1:3000", "live"), ("http://10.0.0.1", "simulated")]:
            with self.assertRaises(SystemExit):
                Relay(site, "x" * 40, mode)
        with self.assertRaises(SystemExit):
            Relay("https://example.test", "short", "live")

    def test_a_malformed_website_answer_does_not_stop_the_connector(self):
        config = NS(mode="simulated", site="http://127.0.0.1:1", secret=lambda: "x" * 40, slots=[], servers={}, root=self.root)
        service = Service(config)
        answers = [[], {"jobs": None, "leases": None}, {}, {"jobs": [], "leases": []}, KeyboardInterrupt()]

        def send(body, timeout=0):
            a = answers.pop(0)
            if isinstance(a, BaseException):
                raise a
            return a

        service.relay.send = send
        with mock.patch("angkor_mt5.service.time.sleep"), self.assertLogs("angkor", "WARNING") as log:
            self.assertRaises(KeyboardInterrupt, service.run)
        self.assertEqual((answers, len(log.output)), ([], 3))

    def test_example_config_is_valid_and_demo_only(self):
        c = Config(HERE / "config.example.json")
        self.assertEqual(c.mode, "live")
        self.assertTrue(all(s["type"] == "demo" for s in c.servers.values()))
        self.assertFalse(any(s["zoneVerified"] for s in c.servers.values()))

    def test_real_servers_need_the_owner_switch(self):
        c = json.loads((HERE / "config.example.json").read_text(encoding="utf-8"))
        c["servers"].append({**c["servers"][0], "key": "second", "server": "Second-Server", "type": "real"})
        file = self.root / "config.json"
        for switch in (None, False, "true", 1):
            file.write_text(json.dumps({**c, "allow_real_accounts": switch}))
            self.assertRaises(SystemExit, Config, file)
        file.write_text(json.dumps({**c, "allow_real_accounts": True}))
        self.assertEqual([s["type"] for s in Config(file).servers.values()], ["demo", "real"])
        c["servers"][1]["type"] = "contest"
        file.write_text(json.dumps({**c, "allow_real_accounts": True}))
        self.assertRaises(SystemExit, Config, file)

    def test_no_trading_calls_in_the_source(self):
        code = "\n".join(f.read_text(encoding="utf-8") for f in (HERE / "angkor_mt5").glob("*.py"))
        self.assertIsNone(re.search(r"order_send|order_check|TRADE_ACTION|positions_|orders_get|\.Buy\(|\.Sell\(", code))


if __name__ == "__main__":
    unittest.main()
