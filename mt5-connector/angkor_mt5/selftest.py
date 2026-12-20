"""Checks that need no website, no MT5 account and no password. Run on the VPS after an installation:

    python -m angkor_mt5 --self-test      the program itself, with SIMULATED accounts in a temporary folder
    python -m angkor_mt5 --benchmark      how much one real, empty MT5 terminal of each slot uses on this computer

A pass here is not evidence of a broker connection.
"""
import base64
import datetime as dt
import json
import subprocess
import tempfile
import time
from decimal import Decimal
from pathlib import Path

from .files import MARKER, SlotFolder
from .policy import Refused
from .reader import Reader
from .sealed import Box
from .simulator import A, SimulatedMT5


def _seal(box, lease, password):
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import padding

    key = serialization.load_der_public_key(base64.b64decode(box.public))
    text = json.dumps({"lease": lease, "password": password}).encode()
    return base64.b64encode(key.encrypt(text, padding.OAEP(padding.MGF1(hashes.SHA256()), hashes.SHA256(), None))).decode()


def self_test():
    results = []

    def check(name, test):
        try:
            ok = test()
        except Exception as e:
            ok = False
            name += f" ({type(e).__name__})"
        results.append(ok)
        print(f"{'PASS' if ok else 'FAIL'}  {name}")

    def refused(code, call):
        try:
            call()
        except Refused as e:
            return e.code == code
        return False

    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "slots" / "slot-1"
        path.mkdir(parents=True)
        (path / MARKER).write_text("self-test")
        folder = SlotFolder(path, Path(tmp) / "slots")
        reader = Reader(SimulatedMT5(folder), folder, 0.2, 0.01)
        start = int(dt.datetime(2026, 12, 1, tzinfo=dt.timezone.utc).timestamp()) - 7 * 3600
        end = int(dt.datetime(2027, 1, 1, tzinfo=dt.timezone.utc).timestamp()) - 7 * 3600

        def read():
            reader.login("5550001", A, "sim-investor-A", "NY+7")
            got = reader.deals(start, end)
            trades = [d for d in got["deals"] if d["type"] in ("DEAL_TYPE_BUY", "DEAL_TYPE_SELL")]
            net = sum(Decimal(d[k]) for d in trades for k in ("profit", "commission", "swap", "fee"))
            return got["complete"] and got["balanced"] and len(got["deals"]) == 3 and net == Decimal("9.75")

        def sealed():
            box = Box()
            return box.open(_seal(box, "lease-1", "not-a-real-password"), "lease-1") == "not-a-real-password"

        check("password box: sealed in a browser, opened only here", sealed)
        check("investor sign-in, history and P&L (simulated)", read)
        check("the slot is emptied after a session", lambda: reader.close() is None and not folder.leftovers())
        check("a master password is refused", lambda: refused("not-read-only", lambda: reader.login("5550001", A, "sim-master-A", "NY+7")))
        check("a wrong password is refused", lambda: refused("bad-credentials", lambda: reader.login("5550001", A, "wrong", "NY+7")))
        reader.close()
    print("Simulated accounts only. No broker, website or password was used.")
    return all(results)


def _window(pid):
    """Has this process opened a visible window?"""
    import ctypes
    from ctypes import wintypes

    found = []

    @ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
    def each(handle, _):
        owner = wintypes.DWORD()
        ctypes.windll.user32.GetWindowThreadProcessId(handle, ctypes.byref(owner))
        if owner.value == pid and ctypes.windll.user32.IsWindowVisible(handle):
            found.append(handle)
        return True

    ctypes.windll.user32.EnumWindows(each, 0)
    return bool(found)


def benchmark(config, settle=30, sample=20):
    """Start each slot's own terminal without any account, measure it, stop it. Nothing is signed in."""
    import psutil

    memory, cores = psutil.virtual_memory(), psutil.cpu_count()
    print(f"This computer: {cores} logical CPUs, {memory.total / 2**30:.1f} GB RAM, {memory.available / 2**30:.1f} GB free, CPU {psutil.cpu_percent(2):.0f}% before the test")
    rows = []
    for s in config.slots:
        folder = SlotFolder(s["path"], config.root)
        if not folder.exe.is_file():
            print(f"SKIP  {s['id']}: no terminal64.exe")
            continue
        try:
            folder.lock()
        except Refused:
            raise SystemExit("The connector is running. Stop it first: vps\\Control-AngkorMT5.ps1 -Do Stop") from None
        try:
            folder.reset()
            begin = time.monotonic()
            subprocess.Popen([str(folder.exe), "/portable"], cwd=folder.path)
            # A terminal that updates itself starts again as a new process, so always look at the folder, not at one process.
            while not any(_window(p.pid) for p in folder.processes()) and time.monotonic() - begin < 90:
                time.sleep(0.1)
            opened = time.monotonic() - begin
            time.sleep(settle)
            running = folder.processes()
            try:
                for p in running:
                    p.cpu_percent(None)
                time.sleep(sample)
                cpu = sum(p.cpu_percent(None) for p in running)
                used = [p.memory_info() for p in running]
            except psutil.NoSuchProcess:
                used = []
            if not used:
                print(f"FAIL  {s['id']}: the terminal closed by itself. It may have been updating; run this again.")
                continue
            ram, private = sum(u.rss for u in used), sum(u.private for u in used)
            rows.append((cpu, private))
            print(f"{s['id']}: window after {opened:.1f} s, {ram / 2**20:.0f} MB in RAM, {private / 2**20:.0f} MB reserved, {cpu:.1f}% of one CPU while idle")
        finally:
            folder.reset()
            folder.unlock()
    if rows:
        each = max(r[1] for r in rows)
        spare = memory.available - max(1.5 * 2**30, memory.total * 0.2)
        print(f"Memory for terminals, keeping 1.5 GB or 20% free: room for about {max(0, int(spare // each))} at the same time.")
        print("This is an upper limit from empty terminals. A signed-in terminal uses more. Add one slot at a time and watch the admin page.")
    return bool(rows)
