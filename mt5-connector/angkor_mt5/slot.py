"""Slot process. The MetaTrader5 package handles one terminal per process, so every slot has its own process.
The private key and the decrypted password exist only here."""
from .files import SlotFolder
from .policy import CODES, Refused
from .reader import Reader
from .sealed import Box


def load_mt(mode, folder):
    if mode == "simulated":
        from .simulator import SimulatedMT5

        return SimulatedMT5(folder)
    import MetaTrader5

    return MetaTrader5


def run(pipe, mode, path, root, evidence_wait):
    folder = SlotFolder(path, root)
    reader = Reader(load_mt(mode, folder), folder, evidence_wait, 0.02 if mode == "simulated" else 0.6)
    box = None
    while True:
        try:
            job = pipe.recv()
        except (EOFError, OSError, KeyboardInterrupt):
            # The supervisor is gone (stopped, crashed or killed): forget the member's account now, not at the next start.
            if folder.locked:
                reader.close()
            return
        try:
            if job["op"] == "prepare":
                folder.lock()  # an older connector may still be closing this slot's terminal
                reader.close()
                box = Box()
                reply = {"keyId": box.id, "publicKey": box.public}
            elif job["op"] == "login":
                if not box:
                    raise Refused("sealed-invalid")
                password, box = box.open(job["sealed"], job["lease"]), None
                try:
                    reply = reader.login(job["login"], job["server"], password, job["zone"], job["kind"])
                finally:
                    del password  # Python cannot wipe a string; the process keeps no reference to it
            elif job["op"] == "sync":
                reply = reader.deals(int(job["start"]), int(job["end"]))
            else:
                raise Refused("worker-error")
            pipe.send({"ok": True, **reply})
        except Refused as e:
            pipe.send({"ok": False, "error": e.code if e.code in CODES else "worker-error"})
        except Exception:  # no message or traceback: it could contain account details
            pipe.send({"ok": False, "error": "worker-error"})
