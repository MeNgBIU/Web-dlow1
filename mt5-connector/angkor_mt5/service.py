"""Supervisor: one thread and one process per slot, one long-poll to the website."""
import logging
import multiprocessing as mp
import queue
import threading
import time
import uuid

from . import VERSION, slot
from .files import SlotFolder
from .relay import Relay

log = logging.getLogger("angkor")
LIMIT = {"prepare": 60, "login": 200, "sync": 75}
MAX_QUEUE = 4
FORGET_AFTER = 600


class Slot:
    def __init__(self, service, spec):
        self.service, self.id, self.servers, self.path = service, spec["id"], spec["servers"], spec["path"]
        self.state, self.lease, self.key = "resetting", None, {}
        self.jobs = queue.Queue(MAX_QUEUE)
        self.dropped = set()
        self.proc = self.pipe = None
        self.clock = None

    def view(self):
        return {"id": self.id, "state": self.state, "lease": self.lease, "servers": self.servers, **self.key}

    # -- process handling (slot thread only) --
    def start(self):
        c = self.service.config
        self.pipe, child = mp.Pipe()
        self.proc = mp.Process(target=slot.run, args=(child, c.mode, self.path, str(c.root), c.evidence_wait), daemon=True)
        self.proc.start()
        child.close()

    def kill(self):
        if self.proc:
            self.proc.kill()
            self.proc.join(10)
            self.pipe.close()
        self.proc = None

    def call(self, op, **data):
        """Serialized: one SDK call at a time per slot. A hung terminal is killed, never waited for."""
        try:
            if not self.proc or not self.proc.is_alive():
                self.start()
            self.pipe.send({"op": op, **data})
            if self.pipe.poll(LIMIT[op]):
                return self.pipe.recv()
            error = "timeout"
        except (EOFError, OSError):
            error = "worker-error"
        self.kill()
        return {"ok": False, "error": error}

    def prepare(self):
        """Forget any account, then offer the slot again with a fresh one-time key."""
        self.state, self.lease, self.key = "resetting", None, {}
        self.service.report()
        while True:
            r = self.call("prepare")
            if r["ok"]:
                break
            log.error("slot %s: reset failed (%s)", self.id, r["error"])
            self.state = "error"
            self.service.report()
            time.sleep(15)
        self.key = {"keyId": r["keyId"], "publicKey": r["publicKey"]}
        self.state = "free"
        self.service.report()

    def drop(self, lease):
        """The website no longer knows this session, so the account must be forgotten."""
        if lease not in self.dropped:
            self.dropped.add(lease)
            try:
                self.jobs.put_nowait({"type": "drop", "lease": lease})
            except queue.Full:
                self.dropped.discard(lease)  # tried again on the next poll

    def loop(self):
        try:
            self.prepare()
            while True:
                self.work(self.jobs.get())
        except Exception as e:
            log.critical("slot %s stopped: %s", self.id, type(e).__name__)
            self.state, self.key = "error", {}

    def work(self, job):
        kind, lease = job["type"], job["lease"]
        if kind == "drop":
            if self.lease == lease:
                self.prepare()
            self.dropped.discard(lease)
            return
        if lease in self.dropped:
            return
        if kind == "login":
            server = self.service.config.servers.get(job["server"])
            if self.state != "free" or job.get("keyId") != self.key.get("keyId"):
                r = {"ok": False, "error": "worker-error"}
            elif not server or not server["verified"] or job["server"] not in self.servers:
                r = {"ok": False, "error": "unsupported-server"}
            else:
                self.state, self.lease, self.key = "busy", lease, {}
                r = self.call("login", lease=lease, login=job["login"], server=server["server"], sealed=job["sealed"], zone=server["zone"], kind=server["type"])
                if r["ok"]:
                    self.state = "live"
        elif self.lease != lease:
            r = {"ok": False, "error": "not-connected"}
        else:
            r = self.call("sync", start=job["start"], end=job["end"])
        log.info("slot %s: %s %s", self.id, kind, "ok" if r["ok"] else r["error"])
        self.note_clock(r.pop("offset", None), r.get("clock"))
        self.service.report([{"job": job["id"], "lease": lease, "slot": self.id, **r}])
        # Any failed login, and any sync where identity or access changed, ends the session immediately.
        if not r["ok"] and self.lease == lease and r["error"] != "history-unavailable":
            self.prepare()


    def note_clock(self, offset, clock):
        """Tell the owner once per change what the server clock really is, to set server_timezone in config.json."""
        if offset is None or (offset, clock) == self.clock:
            return
        self.clock = (offset, clock)
        text = f"UTC{offset / 3600:+g}"
        if clock == "ok":
            log.info("slot %s: server clock is %s now and agrees with server_timezone", self.id, text)
        else:
            log.warning("slot %s: server clock is %s now but server_timezone says otherwise: fix config.json", self.id, text)


class Monitor(threading.Thread):
    """CPU and memory of this computer and of the slot terminals, for the owner's admin page."""

    def __init__(self, folders):
        super().__init__(name="monitor", daemon=True)
        self.folders, self.latest = folders, None

    def run(self):
        import psutil

        while True:
            try:
                memory, terminals = psutil.virtual_memory(), []
                for name, folder in self.folders.items():
                    for p in folder.processes():
                        terminals.append({"slot": name, "cpu": round(p.cpu_percent(None), 1), "ram": p.memory_info().rss})
                self.latest = {
                    "cpu": psutil.cpu_percent(None),
                    "cores": psutil.cpu_count(),
                    "ramUsed": memory.total - memory.available,
                    "ramTotal": memory.total,
                    "terminals": terminals,
                }
            except Exception as e:  # a terminal may end while it is measured
                log.debug("monitor: %s", type(e).__name__)
            time.sleep(30)


class Service:
    def __init__(self, config):
        if not config.site:
            raise SystemExit("site_url is not set yet. Run vps\\Setup-AngkorMT5.ps1 -SiteUrl https://your-site")
        self.config = config
        self.relay = Relay(config.site, config.secret(), config.mode)
        self.boot, self.seq, self.lock = str(uuid.uuid4()), 0, threading.Lock()
        self.monitor = Monitor({s["id"]: SlotFolder(s["path"], config.root) for s in config.slots})  # stops now when a folder is not a slot
        self.slots = [Slot(self, s) for s in config.slots]

    def stop(self):
        """Ctrl+C: let every slot process forget its account before this one ends."""
        for s in self.slots:
            if s.proc:
                s.pipe.close()
                s.proc.join(20)

    def snapshot(self):
        with self.lock:
            self.seq += 1
            names = ("key", "broker", "server", "type", "verified", "zoneVerified")
            return {
                "boot": self.boot,
                "seq": self.seq,
                "mode": self.config.mode,
                "version": VERSION,
                "resources": self.monitor.latest,
                "slots": [s.view() for s in self.slots],
                "servers": [{k: s[k] for k in names} for s in self.config.servers.values()],
            }

    def report(self, results=()):
        """Send slot state (and results). A lost result is retried briefly; the website also has its own deadline."""
        for attempt in range(4 if results else 1):
            try:
                self.relay.send({**self.snapshot(), "wait": 0, "results": list(results)}, timeout=20)
                return
            except Exception as e:
                log.warning("website not reached: %s", type(e).__name__)
                if results:
                    time.sleep(1 + attempt)

    def run(self):
        delay, reached, online = 1, time.monotonic(), False
        self.monitor.start()
        by_id = {s.id: s for s in self.slots}
        log.info("connector %s, mode %s, %d slot(s)", VERSION, self.config.mode, len(self.slots))
        for s in self.slots:
            threading.Thread(target=s.loop, name=s.id, daemon=True).start()
        while True:
            try:
                answer = self.relay.send({**self.snapshot(), "wait": 20, "results": []})
                jobs, valid = list(answer["jobs"]), set(answer["leases"])  # a malformed answer counts as "not reached"
                if not online:
                    log.info("website reached (after %d s)", time.monotonic() - reached)
                    online = True
                delay, reached = 1, time.monotonic()
            except Exception as e:
                log.warning("website not reached: %s %s; retry in %ss", type(e).__name__, getattr(e, "code", ""), delay)
                online = False
                time.sleep(delay)
                delay = min(30, delay * 2)
                if time.monotonic() - reached > FORGET_AFTER:  # nobody can end these sessions, so end them here
                    for s in self.slots:
                        if s.lease:
                            s.drop(s.lease)
                continue
            for job in jobs:
                target = by_id.get(job.get("slot"))
                if target:
                    try:
                        target.jobs.put_nowait(job)
                    except queue.Full:
                        self.report([{"job": job["id"], "lease": job["lease"], "slot": target.id, "ok": False, "error": "worker-error"}])
            for s in self.slots:
                if s.lease and s.lease not in valid:
                    s.drop(s.lease)
