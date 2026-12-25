"use client";
// The chart page's workspace. The native chart can stand there up to six times: each with its own symbol, timeframe, indicators, colours and
// tools, all on one price connection. The toolbars belong to the chart in use. Demo and MT5 charts stay alone, as they always were.
import { Maximize2, Minimize2, Rewind } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { BRAND } from "@/lib/brand";
import { load, save } from "@/lib/data";
import { apart, arrange, choose, CHOICES, cleanOptions, DEFAULT_OPTIONS, LAYOUTS, put, together, type Desk, type Layout } from "@/lib/desk";
import { Drawings, MAX_DRAWINGS, newId } from "@/lib/drawings";
import { STEP, type Tf } from "@/lib/market/candles";
import { MarketFeed, type Feed } from "@/lib/marketFeed";
import { Replay, type ReplayState, type Shown } from "@/lib/replay";
import type { Prefs } from "@/lib/toolPrefs";
import Chart, { type Hand, type Host, type Mine, type Props } from "./Chart";
import { LayoutIcon, LayoutMenu } from "./LayoutMenu";
import { useMedia } from "./Parts";
import { ReplayBar } from "./ReplayBar";
import { useFavorites } from "./Timeframes";
import { Modal } from "./ui";
import { useBoards, type Place } from "./useBoards";
import { deskKind, keepOptions, useKept, useLook, usePrefs, wished, writeOldDesk } from "./useKept";

export default function Charts(props: Props) {
  return props.native ? <Workspace {...props} /> : <Solo {...props} />;
}

function Solo(props: Props) {
  const [look, setLook] = useLook(props.workspace);
  const [prefs, setPrefs] = usePrefs(props.workspace);
  const [opts, setOpts] = useState(DEFAULT_OPTIONS);
  const board = useBoards(props.workspace);
  useEffect(() => setOpts(cleanOptions(load("options", DEFAULT_OPTIONS))), []);
  return (
    <Chart
      {...props}
      {...{ look, setLook, prefs, setPrefs, opts, board }}
      setOpts={(next) => {
        setOpts(next);
        keepOptions(next);
      }}
    />
  );
}

/** What was drawn during a replay. It is only in memory, apart from the drawings of the live chart, until the person saves it. */
type Note = { place: Place; store: Drawings };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function Workspace(props: Props) {
  const { t, sym, select, workspace, full } = props;
  const [market] = useState(() => new MarketFeed());
  const [feed, setFeed] = useState<Feed>(market.feed);
  useEffect(() => {
    const deaf = market.onFeed(setFeed);
    const stop = market.start();
    return () => {
      stop();
      deaf();
    };
  }, [market]);

  // ---------- what is kept for the person ----------
  const [kind] = useState(deskKind);
  const [desk, setDesk] = useKept(kind, workspace);
  const [look, setLook] = useLook(workspace);
  const [prefs, setPrefs] = usePrefs(workspace);
  const favorites = useFavorites(true);
  const board = useBoards(workspace);
  const [serverZone, setZone] = useState(() => load("nativeZone", "server") === "server");
  const latest = useRef(desk);
  latest.current = desk;
  const change = useCallback(
    (f: (d: Desk) => Desk) => {
      const next = f(latest.current);
      if (next === latest.current) return;
      latest.current = next;
      setDesk(next);
      writeOldDesk(next, null);
    },
    [setDesk],
  );
  useEffect(() => {
    if (workspace) writeOldDesk(desk, workspace);
  }, [desk, workspace]);

  // The rest of the website knows one symbol: that of the chart in use.
  const first = desk.charts[desk.active];
  const asked = useRef(sym);
  useEffect(() => {
    if (asked.current === sym) return;
    asked.current = sym;
    wished.sym = null;
    change((d) => put(d, d.active, { sym }));
  }, [sym, change]);
  useEffect(() => {
    if (first.sym === sym) return;
    asked.current = first.sym;
    select?.(first.sym);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [first.sym]);
  useEffect(() => () => void (wished.sym = null), []);

  // ---------- the layout ----------
  const phone = useMedia("(max-width: 760px), (max-height: 500px) and (pointer: coarse)");
  const narrow = useMedia("(max-width: 1100px)");
  const flat = useMedia("(orientation: landscape)");
  const screen = phone ? "phone" : narrow ? "tablet" : "desktop";
  const usual = arrange(desk, screen, flat);
  const [large, setLarge] = useState(false); // only the chart in use is shown
  const alone = large || (full && phone);
  const { layout, shown } = alone ? { layout: "1" as Layout, shown: [desk.active] } : usual;
  const multi = shown.length > 1;
  const many = usual.shown.length > 1;
  useEffect(() => void save("deskMulti", many), [many]);
  const [slots, setSlots] = useState<Partial<Record<"top" | "rail" | "foot" | "over", HTMLElement | null>>>({});
  const slot = useMemo(() => {
    const of = (name: string) => (el: HTMLElement | null) => setSlots((s) => ({ ...s, [name]: el }));
    return { top: of("top"), rail: of("rail"), foot: of("foot"), over: of("over") };
  }, []);

  // ---------- the charts on screen ----------
  const now = useRef({ shown, active: desk.active, multi });
  now.current = { shown, active: desk.active, multi };
  const hands = useRef(new Map<number, Hand>());
  const holder = useRef(-1); // the chart that the person moves
  const pointer = useRef(-1); // the chart that is pointed at
  const edge = useRef<number | null>(null); // the moment at the right edge of all charts, when they go together
  const others = (i: number) => [...hands.current].filter(([k]) => k !== i);

  /** The chart that was pressed is the one in use. A tool that was chosen goes over to it, so its first point is already drawn there. */
  const press = (i: number) => {
    holder.current = i;
    const was = now.current.active;
    if (was === i) return;
    const [from, to] = [hands.current.get(was), hands.current.get(i)?.engine()];
    const tools = from?.tools();
    now.current.active = i;
    from?.engine()?.select([]);
    if (tools && tools.tool !== "cross") {
      from!.engine()?.action("tool", "cross");
      to?.action("tool", tools.tool);
    }
    change((d) => ({ ...d, active: i }));
  };
  const symbolOf = (i: number) => latest.current.charts[i]?.sym;
  const crossed = (i: number, at: Parameters<Host["cross"]>[0]) => {
    if (!at && pointer.current !== i) return;
    pointer.current = at ? i : -1;
    if (!now.current.multi || !latest.current.sync.cross) return;
    for (const [k, h] of others(i)) h.engine()?.cross(at && { t: at.t, p: symbolOf(k) === symbolOf(i) ? at.p : null });
  };
  const moved = (i: number, to: number) => {
    if (holder.current !== i || !now.current.multi || !latest.current.sync.time) return;
    edge.current = to;
    for (const [, h] of others(i)) h.engine()?.moveTo(to);
  };
  const align = (i: number) => {
    if (edge.current !== null && holder.current !== i && now.current.multi && latest.current.sync.time) hands.current.get(i)?.engine()?.moveTo(edge.current);
  };

  // ---------- replay ----------
  const [replays, setReplays] = useState<Record<string, Replay>>({}); // "all", or the number of a chart that is replayed by itself
  const running = useRef(replays);
  running.current = replays;
  const [leaving, setLeaving] = useState<{ live: boolean; notes: Note[] } | null>(null);
  const landing = useRef<{ to: number; left: Set<number> } | null>(null);
  const notes = useRef(new Map<string, Note>());
  const keyFor = (i: number) => (running.current.all ? "all" : String(i));
  const replayOf = (i: number) => replays.all ?? replays[i] ?? null;
  const follow = (key: string): number[] => (key === "all" ? now.current.shown : now.current.shown.filter((i) => String(i) === key));
  const beside = (key: string): Shown[] => {
    const all = new Map<string, Shown>();
    for (const i of follow(key)) {
      const { sym: symbol, tf } = latest.current.charts[i];
      all.set(symbol + "|" + tf, market.peek(symbol, tf) ?? { symbol, tf, bars: [], more: false });
    }
    return [...all.values()];
  };
  const make = (key: string, from: Partial<ReplayState> = {}) => {
    const { speed, step } = latest.current.replay;
    return new Replay({ charts: () => beside(key), older: (c) => void market.older(c.symbol, c.tf) }, { speed, step, ...from });
  };
  const active = replayOf(desk.active);
  const start = () => {
    const key = desk.replay.sync ? "all" : String(desk.active);
    landing.current = null;
    setReplays((r) => ({ ...r, [key]: make(key) }));
  };
  /** One clock for all charts, or one for each. The charts go on from where the one in use is. */
  const setSynced = (on: boolean) => {
    change((d) => ({ ...d, replay: { ...d.replay, sync: on } }));
    const from = active ?? Object.values(replays)[0];
    if (!from || on === !!replays.all) return;
    const { at, start, ended, speed, step } = from.state;
    for (const r of Object.values(replays)) r.end();
    const keys = on ? ["all"] : now.current.shown.map(String);
    setReplays(Object.fromEntries(keys.map((k) => [k, make(k, { at, start, ended, speed, step })])));
  };
  // Other candles on screen (a symbol, a timeframe, a layout): the clock may have to load older ones, or has new ones to follow.
  const what = shown.map((i) => desk.charts[i].sym + desk.charts[i].tf).join();
  useEffect(() => {
    for (const r of Object.values(replays)) r.look();
    for (const [, h] of hands.current) h.paint();
  }, [replays, what]);
  useEffect(
    () => () => {
      for (const r of Object.values(running.current)) r.end();
    },
    [],
  );
  const finish = (live: boolean) => {
    const key = keyFor(desk.active);
    const at = running.current[key]?.state.at ?? null;
    landing.current = live || at === null ? null : { to: at, left: new Set(follow(key)) };
    running.current[key]?.end();
    setLeaving(null);
    setReplays(({ [key]: _, ...rest }) => rest);
  };
  /** What was drawn in this replay and is on no other chart that is still being replayed. */
  const drawn = () => {
    const key = keyFor(desk.active);
    const used = new Set(Object.keys(replays).filter((k) => k !== key).flatMap((k) => follow(k).map((i) => noteKey(i, hands.current.get(i)?.place() ?? null))));
    return [...notes.current].filter(([k, n]) => n.store.list.length && !used.has(k)).map(([, n]) => n);
  };
  const leave = (live: boolean) => {
    active?.pause();
    const some = drawn();
    if (some.length) setLeaving({ live, notes: some });
    else finish(live);
  };
  const settle = (keep: boolean) => {
    for (const { place, store } of leaving!.notes) {
      const home = board(place);
      if (keep) home.change([...home.list, ...store.list.slice(0, Math.max(0, MAX_DRAWINGS - home.list.length)).map((d) => ({ ...d, id: newId() }))]);
      store.change([]);
    }
    for (const [k, n] of notes.current) if (!n.store.list.length) notes.current.delete(k);
    finish(leaving!.live);
  };
  // Someone else is signed in now, without a new page: what the person before drew in a replay is not theirs.
  const person = useRef(workspace);
  useEffect(() => {
    const was = person.current;
    if (workspace) person.current = workspace;
    if (!was || !workspace || was === workspace) return;
    for (const r of Object.values(running.current)) r.end();
    notes.current.clear();
    setLeaving(null);
    setReplays({});
  }, [workspace]);
  useEffect(() => {
    // The browser asks before it throws away what was drawn in a replay.
    const ask = (e: BeforeUnloadEvent) => [...notes.current.values()].some((n) => n.store.list.length) && e.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, []);

  // ---------- the drawings ----------
  const placeOf = (i: number, p: Place): Place => {
    const symbol = apart(p.symbol, i, latest.current);
    return symbol === p.symbol ? p : { source: p.source, symbol };
  };
  function noteKey(i: number, p: Place | null) {
    return p ? p.source + "|" + apart(p.symbol, i, latest.current) : "";
  }
  const boards = useMemo(
    () =>
      Array.from({ length: LAYOUTS["6"].spots.length }, (_, i): Mine["board"] => (p, replay) => {
        const place = placeOf(i, p);
        if (!replay) return board(place);
        const key = noteKey(i, p);
        const note = notes.current.get(key) ?? { place, store: new Drawings() };
        notes.current.set(key, note);
        return note.store;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [board, desk.sync.drawings],
  );

  // ---------- what each chart gets ----------
  const joins = useMemo(
    () =>
      boards.map((_, i) => (hand: Hand) => {
        hands.current.set(i, hand);
        return () => void hands.current.delete(i);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const likes = useMemo(() => desk.charts.map(({ ict }): Prefs => (ict ? { ...prefs, ict: { ...prefs.ict, ...ict } } : prefs)), [desk.charts, prefs]);
  const setLikes = (i: number, next: Prefs) => {
    if (!i) return setPrefs(next);
    const { presets, ...ict } = next.ict;
    if (!same(ict, desk.charts[i].ict)) change((d) => put(d, i, { ict }));
    const mine = { ...next, ict: { ...prefs.ict, presets } };
    if (!same(mine, prefs)) setPrefs(mine);
  };
  const offset = feed.status?.offset ?? null;
  const local = !serverZone && offset !== null;
  const [dialog, setDialog] = useState("");
  const buttons = (
    <>
      <button type="button" className={"btn-flat replaybtn" + (active ? " chosen" : "")} aria-pressed={!!active} title={active ? t("ចេញពី Replay", "Exit replay") : t("Bar Replay · មើលទីផ្សារឡើងវិញ", "Bar Replay")} aria-label="Bar Replay" onClick={() => (active ? leave(false) : start())}>
        <Rewind size={19} />
        <span>Replay</span>
      </button>
      <button type="button" className="ic layoutbtn" title={t("ប្លង់ក្រាហ្វ", "Chart layout")} aria-label={t("ប្លង់ក្រាហ្វ", "Chart layout")} aria-haspopup="dialog" onClick={() => setDialog("layout")}>
        <LayoutIcon layout={usual.layout} />
      </button>
    </>
  );
  const grid = LAYOUTS[layout];
  const spotOf = (i: number) => grid.spots[shown.indexOf(i)];
  const [col, row, wide, high] = spotOf(desk.active);
  const part = (n: number, of: number) => (n / of) * 100 + "%";
  const over = { "--l": part(col, grid.cols), "--t": part(row, grid.rows), "--r": part(grid.cols - col - wide, grid.cols), "--b": part(grid.rows - row - high, grid.rows) } as CSSProperties;
  const { top, rail, foot } = slots;

  // Someone who had several charts gets them at once, and not one chart first: who it is takes a moment to find out.
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setWaited(true), 1500);
    return () => clearTimeout(id);
  }, []);
  const wait = !workspace && !waited && load<unknown>("deskMulti", false) === true;

  return (
    <section className={"workspace native" + (multi ? " multi" : "")} aria-label={BRAND + " Native Chart"}>
      <div className="slot" ref={slot.top} />
      <div className="chartframe">
        <div className="slot" ref={slot.rail} />
        <div className="plotcol">
          <div className="cells" data-layout={layout} style={multi ? { gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${grid.rows}, minmax(0, 1fr))` } : undefined}>
            {top && rail && foot && !wait &&
              shown.map((i) => {
                const chart = desk.charts[i];
                const [c, r, w, h] = spotOf(i);
                const replay = replayOf(i);
                const key = keyFor(i);
                return (
                  <Chart
                    key={i}
                    {...props}
                    sym={chart.sym}
                    tf={chart.tf}
                    setTF={(tf) => change((d) => put(d, i, { tf: tf as Tf }))}
                    select={(sym) => change((d) => put(d, i, { sym }))}
                    opts={chart.opts}
                    setOpts={(opts) => change((d) => put(d, i, { opts }))}
                    look={chart.look ?? look}
                    setLook={(next) => (chart.look ? change((d) => put(d, i, { look: next })) : setLook(next))}
                    prefs={likes[i]}
                    setPrefs={(next) => setLikes(i, next)}
                    board={boards[i]}
                    host={{
                      i,
                      multi,
                      active: i === desk.active,
                      isActive: () => now.current.active === i,
                      market,
                      feed,
                      favorites,
                      serverZone,
                      setServerZone: (on) => {
                        save("nativeZone", on ? "server" : "local");
                        setZone(on);
                      },
                      slots: { top, rail, foot, over: slots.over ?? null },
                      style: multi ? { gridArea: `${r + 1} / ${c + 1} / span ${h} / span ${w}` } : undefined,
                      buttons,
                      corner: (multi || (large && many)) && (
                        <button
                          type="button"
                          className="ic cellmax"
                          title={large ? t("បង្ហាញក្រាហ្វទាំងអស់", "Show all charts") : t("ពង្រីកក្រាហ្វនេះ", "Enlarge this chart")}
                          aria-label={large ? t("បង្ហាញក្រាហ្វទាំងអស់", "Show all charts") : t("ពង្រីកក្រាហ្វនេះ", "Enlarge this chart")}
                          onClick={() => setLarge(!large)}
                        >
                          {large ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                        </button>
                      ),
                      replay,
                      bar: replay && (
                        <ReplayBar
                          key={key}
                          t={t}
                          replay={replay}
                          shift={local ? 7 - offset! / 3600 : 0}
                          zone={local ? "UTC+7" : t("ម៉ោង Server", "server time")}
                          frames={[...new Set(follow(key).map((k) => desk.charts[k].tf))].sort((a, b) => STEP[a] - STEP[b])}
                          many={multi}
                          synced={desk.replay.sync}
                          setSynced={setSynced}
                          speed={(speed) => {
                            replay.speed(speed);
                            change((d) => ({ ...d, replay: { ...d.replay, speed } }));
                          }}
                          step={(step) => {
                            replay.step(step);
                            change((d) => ({ ...d, replay: { ...d.replay, step } }));
                          }}
                          leave={leave}
                        />
                      ),
                      landing,
                      beside: () => beside(keyFor(i)),
                      join: joins[i],
                      press: () => press(i),
                      held: () => void (holder.current = i),
                      cross: (at) => crossed(i, at),
                      moved: (to) => moved(i, to),
                      fresh: () => {
                        align(i);
                        for (const [, h] of others(i)) h.paint();
                      },
                      everywhere: many ? () => {
                        const mine = chart.look ?? look;
                        setLook(mine);
                        change((d) => ({ ...d, charts: d.charts.map((c, k) => (k && c.look ? { ...c, look: mine } : c)) }));
                      } : undefined,
                    }}
                  />
                );
              })}
            {multi && <div className="over" style={over} ref={slot.over} />}
          </div>
          <div className="slot" ref={slot.foot} />
        </div>
      </div>
      {dialog === "layout" && (
        <LayoutMenu
          t={t}
          desk={desk}
          now={usual.layout}
          choices={CHOICES[screen].map((l) => (phone && flat && l === "2r" ? "2c" : l))}
          choose={(l) => {
            setLarge(false);
            change((d) => choose(d, screen, l, look, prefs.ict));
            setDialog("");
          }}
          sync={(k, on) => {
            change((d) => together(d, k, on));
            if (k === "cross" && !on) for (const [, h] of hands.current) h.engine()?.cross(null);
            if (k !== "time") return;
            edge.current = null;
            const to = on ? hands.current.get(desk.active)?.engine()?.edge() : null;
            holder.current = desk.active;
            if (typeof to === "number") moved(desk.active, to);
          }}
          replaySync={setSynced}
          close={() => setDialog("")}
        />
      )}
      {leaving && (
        <Modal title={t("គំនូរក្នុង Replay", "Drawings of the replay")} close={() => setLeaving(null)}>
          <p>
            {t("ចំនួនគំនូរដែលអ្នកបានគូរក្នុង Replay៖", "Drawings that you made in the replay:")} <b>{leaving.notes.reduce((n, x) => n + x.store.list.length, 0)}</b>. {t("គំនូរទាំងនេះមិននៅលើក្រាហ្វផ្ទាល់ទេ។", "They are not on the live chart.")}
          </p>
          {leaving.notes.some((n) => board(n.place).list.length + n.store.list.length > MAX_DRAWINGS) && <p className="muted">{t("ក្រាហ្វផ្ទាល់ពេញហើយ។ មានតែគំនូរដំបូងៗទេដែលអាចរក្សាទុកបាន។", "The live chart is almost full. Only the first ones will fit.")}</p>}
          <div className="leavefoot">
            <button type="button" className="outline" onClick={() => settle(false)}>
              {t("បោះបង់គំនូរ", "Discard them")}
            </button>
            <button type="button" className="primary" onClick={() => settle(true)}>
              {t("រក្សាទុកលើក្រាហ្វផ្ទាល់", "Save to the live chart")}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
