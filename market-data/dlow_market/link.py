"""Outbound-only channel to the website. The VPS opens no port: it calls the site over HTTPS and signs each message.

One connection stays open, so a price does not wait for a new handshake.
"""
import hashlib
import hmac
import http.client
import json
import secrets
import ssl
import time
from urllib.parse import urlsplit

PATH = "/market/ingest"


class Refused(Exception):
    """The website answered, but did not accept the message. The text is a short code."""


class Link:
    def __init__(self, site, secret, local=False):
        u = urlsplit(site)
        self.plain = u.scheme == "http" and u.hostname == "127.0.0.1" and local
        if (u.scheme != "https" and not self.plain) or not u.hostname or u.path not in ("", "/") or u.query or u.username:
            raise SystemExit("site_url must be the https:// address of the website, with nothing after the name")
        if len(secret) != 64:
            raise SystemExit("bridge.secret must have 64 characters. Run the setup again.")
        self.host, self.port, self.secret = u.hostname, u.port, secret.encode()
        self.path = "/ingest" if self.plain else PATH  # tests talk to the market data server itself
        self.rtt = None
        self.connection = None

    def send(self, body, timeout=20):
        raw = json.dumps(body, separators=(",", ":"), allow_nan=False).encode()
        stamp, nonce = str(int(time.time())), secrets.token_hex(16)
        text = "\n".join(("POST", PATH, stamp, nonce, hashlib.sha256(raw).hexdigest()))
        headers = {
            "Content-Type": "application/json",
            "User-Agent": "DlowMarketBridge/1",
            "X-Market-Time": stamp,
            "X-Market-Nonce": nonce,
            "X-Market-Signature": hmac.new(self.secret, text.encode(), hashlib.sha256).hexdigest(),
        }
        start = time.monotonic()
        try:
            if not self.connection:
                if self.plain:
                    self.connection = http.client.HTTPConnection(self.host, self.port, timeout=timeout)
                else:  # the certificate and the name are always checked
                    self.connection = http.client.HTTPSConnection(self.host, self.port, timeout=timeout, context=ssl.create_default_context())
                self.connection.connect()
                start = time.monotonic()  # the handshake is not part of the round trip
            self.connection.request("POST", self.path, raw, headers)
            answer = self.connection.getresponse()
            status, data = answer.status, answer.read(1_000_000)
        except (OSError, http.client.HTTPException):
            self.close()
            raise
        self.rtt = round((time.monotonic() - start) * 1000)
        try:
            reply = json.loads(data)
        except ValueError:
            reply = None
        if status != 200 or not isinstance(reply, dict):
            self.close()
            code = reply.get("error") if isinstance(reply, dict) else None
            raise Refused(code if isinstance(code, str) and len(code) < 40 else f"http-{status}")
        return reply

    def close(self):
        if self.connection:
            self.connection.close()
        self.connection = None
