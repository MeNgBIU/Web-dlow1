"""Outbound-only channel to the website. The VPS opens no port: it calls the site over HTTPS and signs each request."""
import hashlib
import hmac
import json
import secrets
import ssl
import time
import urllib.request
from urllib.parse import urlsplit

PATH = "/api/mt5-relay"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


class Relay:
    def __init__(self, site, secret, mode):
        u = urlsplit(site)
        local = u.scheme == "http" and u.hostname in ("127.0.0.1", "localhost") and mode == "simulated"
        if u.scheme != "https" and not local:
            raise SystemExit("site_url must be https:// (plain http is allowed only for a simulated connector on this PC)")
        if len(secret) < 32:
            raise SystemExit("The worker secret must have at least 32 characters.")
        self.url = f"{u.scheme}://{u.netloc}{PATH}"
        self.secret = secret.encode()
        self.opener = urllib.request.build_opener(
            NoRedirect, urllib.request.ProxyHandler({}), urllib.request.HTTPSHandler(context=ssl.create_default_context())
        )

    def send(self, body, timeout=40):
        raw = json.dumps(body, separators=(",", ":"), allow_nan=False).encode()
        stamp, nonce = str(int(time.time())), secrets.token_hex(16)
        text = "\n".join(("POST", PATH, stamp, nonce, hashlib.sha256(raw).hexdigest()))
        headers = {
            "Content-Type": "application/json",
            "User-Agent": "AngkorMT5Connector/1",
            "X-Worker-Time": stamp,
            "X-Worker-Nonce": nonce,
            "X-Worker-Signature": hmac.new(self.secret, text.encode(), hashlib.sha256).hexdigest(),
        }
        with self.opener.open(urllib.request.Request(self.url, raw, headers, method="POST"), timeout=timeout) as r:
            return json.loads(r.read(8_000_000))
