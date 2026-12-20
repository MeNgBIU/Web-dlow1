import argparse
import logging
import logging.handlers
from pathlib import Path

from .config import Config
from .files import clean_all
from .service import Service

if __name__ == "__main__":
    p = argparse.ArgumentParser(prog="angkor_mt5", description="Angkor read-only MT5 connector")
    p.add_argument("--config", default="config.json")
    p.add_argument("--log", help="log file (rotated; contains no logins, passwords or amounts)")
    p.add_argument("--clean", action="store_true", help="after a stop: empty every slot, then exit")
    p.add_argument("--self-test", action="store_true", help="check this installation with simulated accounts; needs no website or password")
    p.add_argument("--benchmark", action="store_true", help="measure one empty MT5 terminal of each slot; the connector must be stopped")
    a = p.parse_args()
    if a.self_test or a.benchmark:
        from .selftest import benchmark, self_test

        raise SystemExit(0 if (benchmark(Config(a.config)) if a.benchmark else self_test()) else 1)
    if a.clean:
        left = clean_all(Config(a.config))
        print(f"FAIL  not emptied: {', '.join(left)}" if left else "PASS  every slot is empty.")
        raise SystemExit(1 if left else 0)
    handlers = [logging.StreamHandler()]
    if a.log:
        Path(a.log).parent.mkdir(parents=True, exist_ok=True)
        handlers.append(logging.handlers.RotatingFileHandler(a.log, maxBytes=1_000_000, backupCount=3, encoding="utf-8"))
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s", handlers=handlers)
    service = Service(Config(a.config))
    try:
        service.run()
    except KeyboardInterrupt:
        service.stop()
        print("Stopped.")
