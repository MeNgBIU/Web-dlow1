"""One slot = one portable terminal folder that belongs to this connector and to nothing else."""
import datetime as dt
import os
import shutil
import time
from pathlib import Path

from .policy import Refused

MARKER = "ANGKOR_SLOT.txt"
# Account-specific data. config/servers.dat (the broker's server list) is kept on purpose.
PURGE = ("bases", "logs", "MQL5/Logs", "Tester", "config/accounts.dat")
COMMON_INI = (
    "[Common]\r\nKeepPrivate=0\r\nNewsEnable=0\r\nCertInstall=0\r\n"
    "[Experts]\r\nAllowLiveTrading=0\r\nAllowDllImport=0\r\nEnabled=0\r\n"
)


class SlotFolder:
    def __init__(self, path, root):
        self.path = Path(path).resolve()
        self.exe = self.path / "terminal64.exe"
        self._lock = None
        # Three independent guards against ever touching the owner's own terminal.
        if Path(root).resolve() not in self.path.parents:
            raise SystemExit(f"Slot folder must be inside slots_root: {self.path.name}")
        if not (self.path / MARKER).is_file():
            raise SystemExit(f"Slot folder {self.path.name} has no {MARKER}. Create it with New-AngkorSlot.ps1.")
        low = str(self.path).lower()
        if "\\program files" in low or "\\appdata\\roaming\\metaquotes" in low:
            raise SystemExit("A slot cannot use an installed or personal terminal folder.")

    @property
    def locked(self):
        return self._lock is not None

    def lock(self):
        """Hold this slot for one process. Windows frees the lock when that process ends, however it ends."""
        if self._lock:
            return
        import msvcrt

        f = open(self.path / "ANGKOR_SLOT.lock", "a+b")
        try:
            f.seek(0)
            msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError:
            f.close()
            raise Refused("slot-dirty") from None
        self._lock = f

    def unlock(self):
        if self._lock:
            self._lock.close()
            self._lock = None

    def processes(self):
        import psutil

        me = os.path.normcase(str(self.exe))
        return [p for p in psutil.process_iter(["exe"]) if p.info["exe"] and os.path.normcase(p.info["exe"]) == me]

    def stop_terminal(self):
        """Stop only the terminal whose executable is this slot's own file."""
        import psutil

        procs = self.processes()
        for p in procs:
            try:
                p.terminate()
            except psutil.NoSuchProcess:
                pass
        if psutil.wait_procs(procs, timeout=15)[1]:
            raise Refused("slot-dirty")

    def command_line_has(self, secret):
        import psutil

        for p in self.processes():
            try:
                if any(secret in part for part in p.cmdline()):
                    return True
            except psutil.Error:
                continue
        return False

    def leftovers(self):
        return [rel for rel in PURGE if (self.path / rel).exists()]

    def reset(self):
        """Forget the previous account: stop the terminal, delete its data, switch password saving off."""
        self.stop_terminal()
        for _ in range(10):
            for rel in self.leftovers():
                target = self.path / rel
                if target.is_dir():
                    shutil.rmtree(target, ignore_errors=True)
                else:
                    try:
                        target.unlink()
                    except OSError:
                        pass
            if not self.leftovers():
                break
            time.sleep(0.5)
        else:
            raise Refused("slot-dirty")
        (self.path / "config").mkdir(exist_ok=True)
        (self.path / "config" / "common.ini").write_bytes(COMMON_INI.encode("utf-16"))

    def journal(self, since):
        """Journal lines written from the day the login started. The folder is emptied before each login."""
        lines, day = [], since.date()
        while day <= dt.datetime.now().date():
            f = self.path / "logs" / f"{day:%Y%m%d}.log"
            if f.is_file():
                lines += f.read_bytes().decode("utf-16", "ignore").splitlines()
            day += dt.timedelta(days=1)
        return lines


def clean_all(config, wait=40):
    """Empty every slot once its process has let go of it. Returns the ids that could not be emptied."""
    left, end = [], time.time() + wait
    for s in config.slots:
        folder = SlotFolder(s["path"], config.root)
        while True:
            try:
                folder.lock()
                folder.reset()
                break
            except Refused:
                if time.time() > end:
                    left.append(s["id"])
                    break
                time.sleep(0.5)
        folder.unlock()
    return left
