import argparse
import logging
import logging.handlers
from pathlib import Path

from .config import Config
from .service import Service

if __name__ == "__main__":
    p = argparse.ArgumentParser(prog="angkor_mt5", description="Angkor read-only MT5 connector")
    p.add_argument("--config", default="config.json")
    p.add_argument("--log", help="log file (rotated; contains no logins, passwords or amounts)")
    a = p.parse_args()
    handlers = [logging.StreamHandler()]
    if a.log:
        Path(a.log).parent.mkdir(parents=True, exist_ok=True)
        handlers.append(logging.handlers.RotatingFileHandler(a.log, maxBytes=1_000_000, backupCount=3, encoding="utf-8"))
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s", handlers=handlers)
    try:
        Service(Config(a.config)).run()
    except KeyboardInterrupt:
        print("Stopped.")
