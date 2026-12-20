"""The loop: look for new prices, send them, read the history the website asks for, and come back after any failure."""
import http.client
import json
import logging
import secrets
import time

from .link import Refused
from .source import HISTORY, Problem

log = logging.getLogger("dlow_market")
CHUNK = 1000  # candles in one message
BEAT = 2.0  # seconds between two messages when no price changes
AGAIN = 2.0  # seconds before a short history is read a second time
LOOK = 5.0  # seconds between two checks of the account


class Service:
    def __init__(self, source, link, config, sleep=time.sleep):
        self.source, self.link, self.config, self.sleep = source, link, config, sleep
        self.session = secrets.token_hex(8)
        self.seq = 0
        self.greet = True
        self.ready = False
        self.problem = "starting"
        self.waiting = {}  # prices that could not be sent yet: only the newest of each symbol
        self.watch = None  # the charts that are open now, when the website says it
        self.short = {}  # series that were shorter than asked for, and how many candles they had
        self.later = {}  # series that MT5 had no candles for yet, and when to try again
        self.checked = 0.0
        self.sent = 0.0
        self.said = ""
        self.load()

    # ---------- the measured server clock survives a restart, so a closed market can be recognised on a weekend ----------
    def load(self):
        try:
            value = json.loads(self.config.state.read_text(encoding="utf-8"))["offset"]
            self.source.offset = value if isinstance(value, int) else None
        except (OSError, ValueError, KeyError, TypeError):
            pass
        self.saved = self.source.offset

    def save(self):
        if self.source.offset == self.saved:
            return
        self.saved = self.source.offset
        try:
            self.config.state.parent.mkdir(exist_ok=True)
            self.config.state.write_text(json.dumps({"offset": self.saved}), encoding="utf-8")
            log.info("server clock measured: UTC%+g", self.saved / 3600)
        except OSError as e:
            log.warning("state not saved: %s", type(e).__name__)

    def say(self, text):
        """The same trouble is written once, not every few seconds."""
        if text != self.said:
            self.said = text
            log.info(text)

    # ---------- MT5 ----------
    def look(self):
        """Is the dedicated terminal there, with the right read-only demo account? Otherwise no price is sent."""
        try:
            if not self.ready:
                self.source.open()
                self.source.check()
                self.source.choose()
                self.source.last.clear()
                self.ready = True
                self.greet = True
                a = self.source.account
                log.info("reading %s from %s (%s)", ", ".join(s["broker"] for s in self.source.symbols), a.server, a.company)
            else:
                self.source.check()
            self.problem = ""
        except Problem as e:
            # Losing the broker for a moment is normal: the same terminal goes on when it is back.
            if e.code != "not-connected":
                self.ready = False
            self.problem = e.code
            self.say(f"waiting: {e.code}. {e.advice}")

    # ---------- website ----------
    def post(self, **part):
        self.seq += 1
        body = {"v": 1, "session": self.session, "seq": self.seq, "connected": not self.problem, "problem": self.problem,
                "offset": self.source.offset, "rtt": self.link.rtt, **part}
        if self.greet and self.source.symbols and self.source.account:
            body["hello"] = self.source.about()
        reply = self.link.send(body)
        self.sent = time.monotonic()
        if "hello" in body:
            self.greet = False
        watch = reply.get("watch")
        self.watch = {tuple(w) for w in watch if len(w) == 2} if isinstance(watch, list) else None
        if reply.get("hello"):
            self.greet = True  # the website was restarted and has to hear again who is speaking
        return reply

    def fill(self, want):
        """One series of history, in parts. New prices wait in `waiting` meanwhile and go out between two series."""
        key, tf, since = want
        rows, replace = self.source.history(key, tf, since)
        if not rows:  # MT5 is still downloading it: the next series first
            self.later[(key, tf)] = time.monotonic() + 5
            return
        if not since and len(rows) < HISTORY and self.short.get((key, tf)) != len(rows):
            # All the broker has, or MT5 is still loading the rest? Two readings with the same number decide.
            self.short[(key, tf)] = len(rows)
            self.later[(key, tf)] = time.monotonic() + AGAIN
            return
        for i in range(0, len(rows), CHUNK):
            part = rows[i : i + CHUNK]
            self.post(history={"symbol": key, "tf": tf, "rows": part, "replace": replace and i == 0, "done": i + CHUNK >= len(rows)})

    def step(self):
        """One turn. Returns what the website still wants."""
        now = time.monotonic()
        if now - self.checked >= LOOK or (not self.ready and not self.checked):
            self.checked = now
            self.look()
        if self.ready and not self.problem:
            for key, value in self.source.changes(watch=self.watch).items():
                earlier = self.waiting.get(key)
                if earlier:
                    value["moved"] = value["moved"] or earlier["moved"]
                    value["bars"] = {**earlier["bars"], **value["bars"]}
                self.waiting[key] = value
            self.save()
        elif self.waiting:  # the account is no longer checked: nothing that still waits may leave
            self.waiting = {}
            self.source.last.clear()  # read again once everything is in order
        reply = None
        if self.waiting or self.greet or now - self.sent >= BEAT:
            prices = self.waiting if not self.greet else {}
            reply = self.post(prices=prices)
            if prices and not reply.get("hello"):
                self.waiting = {}
        if reply and self.ready and not self.problem and not self.greet:
            want = [w for w in reply.get("want") or [] if self.later.get((w[0], w[1]), 0) < time.monotonic()]
            if want:
                self.fill(want[0])
                if len(want) > 1:
                    self.sent = 0.0  # ask for the next one at once
        return reply

    def run(self):
        wait = 1.0
        while True:
            try:
                self.step()
                if self.said.startswith("website"):
                    self.say("website: connected again")
                wait = 1.0
                self.sleep(self.config.interval if not self.problem else 1.0)
            except Refused as e:
                if str(e) == "replaced":
                    raise SystemExit("Another bridge is sending to the same website. This one stops.") from None
                hint = {"signature": " Copy bridge.secret to the website again.", "clock": " Set the clock of this VPS."}.get(str(e), "")
                self.say(f"website refused: {e}.{hint}")
                self.greet = True
                self.sleep(wait)
                wait = min(30.0, wait * 2)
            except (OSError, http.client.HTTPException) as e:
                self.say(f"website not reachable ({type(e).__name__}); trying again")
                self.sleep(wait)
                wait = min(15.0, wait * 2)
