"""config.json of the market data bridge. It holds no password and no account number."""
import json
import re
from pathlib import Path


class Config:
    def __init__(self, path):
        path = Path(path).resolve()
        self.root = path.parent
        c = json.loads(path.read_text(encoding="utf-8-sig"))
        self.site = str(c.get("site_url") or "").rstrip("/")
        self.broker_match = str(c.get("broker_match") or "").strip()
        if len(self.broker_match) < 3:
            raise SystemExit('config: "broker_match" must be a part of the broker\'s name, for example "Lirunex"')
        self.symbols = c.get("symbols") or []
        names = [s.get("symbol") for s in self.symbols]
        if not names or len(set(names)) != len(names) or not all(isinstance(n, str) and re.fullmatch(r"[A-Z0-9]{3,12}", n) for n in names):
            raise SystemExit('config: "symbols" needs at least one entry such as {"symbol": "XAUUSD"}, each only once')
        if len(names) > 12:
            raise SystemExit("config: at most 12 symbols")
        self.terminal = str(self.root / "terminal" / "terminal64.exe")
        self.state = self.root / "state" / "state.json"
        self.interval = min(2.0, max(0.05, float(c.get("read_every_seconds") or 0.1)))

    def secret(self):
        return (self.root / "bridge.secret").read_text(encoding="utf-8-sig").strip()
