"""python -m dlow_market --config config.json [--check] [--log logs\\bridge.log]"""
import argparse
import datetime as dt
import logging
import logging.handlers
import sys
import time

from . import VERSION
from .config import Config
from .link import Link
from .service import Service
from .source import TIMEFRAMES, Problem, Source


def wall(seconds):
    return (dt.datetime(1970, 1, 1) + dt.timedelta(seconds=seconds)).strftime("%Y-%m-%d %H:%M:%S")


def check(source):
    """Shows what the terminal gives. Sends nothing anywhere and shows no account number."""
    source.open()
    a = source.check()
    print(f"PASS  Terminal and account: {a.company}, server {a.server}, DEMO, read-only (trading is off).")
    for s in source.choose():
        tick = source.mt.symbol_info_tick(s["broker"])
        print(f'PASS  {s["symbol"]} is "{s["broker"]}" at this broker: {s["digits"]} digits, point {s["point"]}, candles from {s["basis"]} prices.')
        if tick and tick.time_msc:
            print(f"      Last price (server time {wall(tick.time_msc / 1000)}): bid {tick.bid} ask {tick.ask} spread {round((tick.ask - tick.bid) / s['point'])} points")
        for tf in TIMEFRAMES:
            rows = source.rows(s, tf, 5000)
            if not rows:  # the terminal downloads history when it is asked the first time
                time.sleep(3)
                rows = source.rows(s, tf, 5000)
            if rows:
                t, o, h, l, c, v = rows[-2] if len(rows) > 1 else rows[-1]
                print(f"      {tf:<3} {len(rows):>5} bars, last closed {wall(t)}  O {o} H {h} L {l} C {c} V {v}")
            else:
                print(f"NOTE  {tf:<3} no history yet. Try again in a minute.")
    print("      Looking for new prices for 70 seconds...")
    moves, end = 0, time.monotonic() + 70
    while time.monotonic() < end:
        moves += sum(x["moved"] for x in source.changes().values())
        time.sleep(0.1)
    if not moves:
        print("NOTE  No new price came. That is normal while the market is closed: live ticks are PENDING, not tested.")
    else:
        print(f"PASS  {moves} new prices.")
        print(f"PASS  Server clock is UTC{source.offset / 3600:+g}." if source.offset is not None else "NOTE  The server clock could not be measured yet.")


def main():
    p = argparse.ArgumentParser(prog="dlow_market")
    p.add_argument("--config", default="config.json")
    p.add_argument("--check", action="store_true")
    p.add_argument("--log")
    args = p.parse_args()
    if args.log:  # under the scheduled task there is no console
        handler = logging.handlers.RotatingFileHandler(args.log, maxBytes=1_000_000, backupCount=3, encoding="utf-8")
    else:
        handler = logging.StreamHandler(sys.stdout)
    logging.basicConfig(level=logging.INFO, handlers=[handler], format="%(asctime)s %(message)s")
    config = Config(args.config)
    import MetaTrader5

    source = Source(MetaTrader5, config)
    if args.check:
        try:
            check(source)
        except Problem as e:
            print(f"FAIL  {e.code}. {e.advice}")
            return 1
        finally:
            MetaTrader5.shutdown()
        return 0
    log = logging.getLogger("dlow_market")
    log.info("version %s", VERSION)
    try:
        Service(source, Link(config.site, config.secret()), config).run()
    except SystemExit as e:
        log.error("%s", e)
        raise
    finally:
        MetaTrader5.shutdown()


if __name__ == "__main__":
    sys.exit(main())
