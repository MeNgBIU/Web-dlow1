"""config.json on the VPS. It holds no passwords and no MT5 logins."""
import json
import re
from pathlib import Path

from .policy import to_utc


class Config:
    def __init__(self, file):
        self.file = Path(file).resolve()
        here = self.file.parent
        c = json.loads(self.file.read_text(encoding="utf-8-sig"))
        self.mode = c.get("mode")
        if self.mode not in ("live", "simulated"):
            raise SystemExit('config: "mode" must be "live" or "simulated"')
        site = c.get("site_url") or ""
        self.site = "" if "REPLACE-WITH" in site else site  # empty: installed, but not told yet which website to call
        self.secret_file = (here / c.get("secret_file", "worker.secret")).resolve()
        self.root = (here / c["slots_root"]).resolve()
        self.evidence_wait = float(c.get("evidence_wait_seconds", 60))
        real = c.get("allow_real_accounts") is True  # off unless the owner turned it on (vps/Add-LiveServer.ps1)
        self.servers = {}
        for s in c["servers"]:
            key = s.get("key", "")
            if not re.fullmatch(r"[a-z0-9-]{2,40}", key) or key in self.servers:
                raise SystemExit(f"config: bad or repeated server key {key!r}")
            if s.get("type") not in ("demo", "real"):
                raise SystemExit(f'config: {key}: "type" must be "demo" or "real"')
            if s["type"] == "real" and not real:
                raise SystemExit(f'config: {key}: real-money servers need "allow_real_accounts": true')
            if not s.get("server") or not s.get("broker"):
                raise SystemExit(f"config: {key}: broker and exact server name are required")
            zone = s.get("server_timezone") or "UTC"
            to_utc(0, zone)  # a bad zone name fails now, not in the middle of a sync
            self.servers[key] = {
                "key": key,
                "broker": s["broker"],
                "server": s["server"],
                "type": s["type"],
                "verified": s.get("verified") is True,
                "zone": zone,
                "zoneVerified": bool(s.get("server_timezone")) and s.get("timezone_verified") is True,
            }
        self.slots = []
        for s in c["slots"]:
            unknown = set(s["servers"]) - set(self.servers)
            if unknown:
                raise SystemExit(f"config: slot {s['id']}: unknown servers {sorted(unknown)}")
            self.slots.append({"id": s["id"], "path": str(self.root / s["id"]), "servers": list(s["servers"])})
        if not self.slots or len({s["id"] for s in self.slots}) != len(self.slots):
            raise SystemExit("config: at least one slot is required, each with its own id")

    def secret(self):
        return self.secret_file.read_text(encoding="utf-8-sig").strip()
