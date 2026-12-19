"""Connector tests. Everything here is SIMULATED with synthetic accounts: no broker, no real terminal."""
import datetime as dt
import decimal
import re
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace as NS

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE))

from angkor_mt5 import policy, sealed  # noqa: E402
from angkor_mt5.config import Config  # noqa: E402
from angkor_mt5.files import MARKER, SlotFolder  # noqa: E402
from angkor_mt5.reader import Reader  # noqa: E402
from angkor_mt5.relay import Relay  # noqa: E402
from angkor_mt5.simulator import A, B, SimulatedMT5  # noqa: E402


def utc(text):
    return int(dt.datetime.fromisoformat(text + "+00:00").timestamp())


DEC = (utc("2026-11-30T17:00:00"), utc("2026-12-31T17:00:00"))
NOV = (utc("2026-10-31T17:00:00"), utc("2026-11-30T17:00:00"))


class SlotCase(unittest.TestCase):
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

    def test_history_error_and_changed_permissions(self):
        self.login(5550006, A, "sim-nohistory")
        self.refuses("history-unavailable", self.reader.deals, *DEC)
        self.reader.close()
        self.login(5550008, A, "sim-changes")
        self.refuses("not-read-only", self._twice)

    def _twice(self):
        self.reader.deals(*DEC)
        self.reader.deals(*DEC)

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

    def test_example_config_is_valid_and_demo_only(self):
        c = Config(HERE / "config.example.json")
        self.assertEqual(c.mode, "live")
        self.assertTrue(all(s["type"] == "demo" for s in c.servers.values()))
        self.assertFalse(any(s["zoneVerified"] for s in c.servers.values()))

    def test_no_trading_calls_in_the_source(self):
        code = "\n".join(f.read_text(encoding="utf-8") for f in (HERE / "angkor_mt5").glob("*.py"))
        self.assertIsNone(re.search(r"order_send|order_check|TRADE_ACTION|positions_|orders_get|\.Buy\(|\.Sell\(", code))


if __name__ == "__main__":
    unittest.main()
