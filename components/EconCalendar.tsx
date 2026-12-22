"use client";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, ExternalLink, FileUp, Globe, RefreshCw, Search, SlidersHorizontal, X, Zap } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BRAND } from "@/lib/brand";
import { load, save } from "@/lib/data";
import {
  askRange,
  cleanFilter,
  daysProblem,
  ECON_CURRENCIES,
  eventDay,
  IMPACTS,
  matches,
  MAX_DAYS,
  nextEvent,
  nextHigh,
  periodDays,
  periodOf,
  stateOf,
  stepDays,
  tidyEvents,
  timeLeft,
  zoneKey,
  zoneName,
  zoneOf,
  ZONES,
  type Days,
  type Period,
} from "@/lib/econView";
import { askFor, COUNTRIES, type EconEvent } from "@/lib/newsView";
import { KH_TZ, zoneParts } from "@/lib/time";
import EconDetails from "./EconDetails";
import { Actual, dash, Flag, Impact, stateName, type Latest } from "./EconParts";
import { Chips, dateName, Fold, Segments, useMedia, Waiting } from "./Parts";
import { Modal, type T } from "./ui";
import { impactName } from "./Upcoming";

type Source = { id: string; name: string; url: string; enabled: boolean; reason: string | null; origin: string | null; lastOk: number | null; lastTry: number | null; error: string | null; stale: boolean; count: number };
type Answer = { events: EconEvent[]; sources: Source[]; latest: Latest[]; canImport: boolean; now: number };

const DAY = 864e5;
const EVERY = 5 * 60e3; // the website itself reads each source at that source's own, slower pace

/** Economic calendar from official sources. No signals, no invented values: what a source does not say is shown as missing. */
export default function EconCalendar({ t, start }: { t: T; start?: EconEvent | null }) {
  const phone = useMedia("(max-width: 760px)");
  const [now, setNow] = useState(() => Date.now()); // renewed twice a minute; the countdown has its own clock
  const [zone, setZone] = useState(() => zoneKey(load<unknown>("econ-zone", "")));
  const tz = zoneOf(zone);
  const today = zoneParts(now, tz).date;
  // A named period follows the date; other days are kept as they were chosen.
  const [chosen, setChosen] = useState<Exclude<Period, "custom"> | Days>(() => {
    const day = start && eventDay(start, tz);
    const week = periodDays("week", today);
    return !day || (day >= week[0] && day <= week[1]) ? "week" : [day, day];
  });
  const [picking, setPicking] = useState(false); // "Custom range" was pressed
  const [open, setOpen] = useState<EconEvent | null>(start ?? null);
  const [sheet, setSheet] = useState(false);
  const [filter, setFilter] = useState(() => cleanFilter(load<unknown>("econ-filter", null)));
  const [query, setQuery] = useState("");
  const [data, setData] = useState<Answer | null>(null);
  const [covered, setCovered] = useState<[number, number][]>([]); // the time the events on the page belong to
  const [failed, setFailed] = useState("");
  const [loading, setLoading] = useState(false);
  const [again, setAgain] = useState(0);
  const [note, setNote] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const tabs = useRef<HTMLDivElement>(null);

  const days = typeof chosen === "string" ? periodDays(chosen, today) : chosen;
  const period = picking ? "custom" : periodOf(days, today);
  const problem = daysProblem(days);
  const [from, to] = problem ? [0, 0] : askRange(days, tz);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30e3);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!from) return;
    const ctl = new AbortController();
    let last = 0;
    async function read() {
      last = Date.now();
      setLoading(true);
      try {
        const parts = askFor([from, to], last);
        const answers: Answer[] = await Promise.all(
          parts.map(async ([a, b]) => {
            const r = await fetch(`/api/econ?from=${a}&to=${b}`, { cache: "no-store", signal: ctl.signal });
            if (!r.ok) throw Error("HTTP " + r.status);
            return r.json();
          }),
        );
        setData({ ...answers[0], events: tidyEvents(answers.flatMap((a) => a.events)) });
        setCovered(parts);
        setFailed("");
        setNow(Date.now());
      } catch (e) {
        if (!ctl.signal.aborted) setFailed(String((e as Error).message)); // what is already on the page stays
      } finally {
        if (!ctl.signal.aborted) setLoading(false);
      }
    }
    read();
    // Not while the page is hidden; coming back to it reads again when the last answer is old.
    const due = () => !document.hidden && Date.now() - last >= EVERY - 1e3 && read();
    const id = setInterval(due, EVERY);
    document.addEventListener("visibilitychange", due);
    return () => {
      ctl.abort();
      clearInterval(id);
      document.removeEventListener("visibilitychange", due);
    };
  }, [from, to, again]);
  // On a phone the periods scroll sideways: keep the chosen one in sight.
  useEffect(() => {
    const box = tabs.current!;
    const on = box.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (on) box.scrollLeft += on.getBoundingClientRect().left - box.getBoundingClientRect().left - (box.clientWidth - on.offsetWidth) / 2;
  }, [period]);

  const all = data?.events ?? [];
  const f = useMemo(() => ({ ...filter, query: query.trim() }), [filter, query]);
  const wanted = all.filter((e) => matches(e, f));
  const inDays = (e: EconEvent) => eventDay(e, tz) >= days[0] && eventDay(e, tz) <= days[1];
  const ready = !problem && covered.some(([a, b]) => a <= from + DAY && b >= to - DAY); // without the margin of askRange; until then the days are unknown, not empty
  const total = all.filter(inDays).length;
  const shown = wanted.filter(inDays);
  const next = nextEvent(wanted, now);
  const enabled = (data?.sources ?? []).filter((s) => s.enabled);
  const lastSync = Math.max(0, ...(data?.sources ?? []).map((s) => s.lastOk ?? 0));
  const allFailed = !!data && enabled.every((s) => !s.lastOk && s.error);
  const noBls = !!data?.sources.some((s) => s.id === "bls" && !s.enabled);
  const level = impactName(t);
  const count = filter.impact.length + filter.currency.length;
  const filtered = count > 0 || !!f.query;
  const changed = filtered || zone !== KH_TZ || period !== "week";
  const stamp = (ms: number) => dateName(t, zoneParts(ms, tz).date, "day") + ", " + zoneParts(ms, tz).time;
  const groups = new Map<string, EconEvent[]>();
  for (const e of shown) groups.set(eventDay(e, tz), [...(groups.get(eventDay(e, tz)) ?? []), e]);

  function narrow(next: Partial<typeof filter>) {
    const v = { ...filter, ...next };
    setFilter(v);
    save("econ-filter", v);
  }
  function clear() {
    narrow({ impact: [], currency: [] });
    setQuery("");
  }
  function show(v: typeof chosen) {
    setPicking(false);
    setChosen(v);
  }
  function chooseZone(key: string) {
    setZone(key);
    save("econ-zone", key);
  }
  /** Days set by hand. They count as "This week" only when that tab itself is pressed. */
  function range(v: Days) {
    setPicking(true);
    setChosen(v);
  }
  async function importIcs(f: File | undefined) {
    if (!f) return;
    setNote("");
    const r = await fetch("/api/econ", { method: "POST", headers: { "Content-Type": "text/calendar", "X-Angkor": "econ-import" }, body: await f.text() });
    const j = await r.json().catch(() => ({}));
    setNote(r.ok ? t(`បាននាំចូល ${j.imported} ព្រឹត្តិការណ៍ BLS`, `Imported ${j.imported} BLS events`) : j.error || "failed");
    if (file.current) file.current.value = "";
    setAgain((n) => n + 1);
  }

  const back = t("រយៈពេលមុន", "Previous period");
  const forward = t("រយៈពេលបន្ទាប់", "Next period");
  const reload = t("ផ្ទុកឡើងវិញ", "Refresh");
  const everything = t("ទាំងអស់", "All");
  const chips = (
    <>
      <Chips label={t("រូបិយប័ណ្ណ", "Currencies")} all={everything} chosen={filter.currency} change={(currency) => narrow({ currency })} choices={ECON_CURRENCIES.map((c) => [c, c])} />
      <Chips label={t("កម្រិតសំខាន់", "Impact")} all={everything} chosen={filter.impact} change={(impact) => narrow({ impact })} choices={IMPACTS.map((k) => [k, level[k]])} />
    </>
  );
  const zones = (
    <label className="econzone">
      <Globe size={18} aria-hidden="true" />
      <span className="quiet">{t("ល្វែងម៉ោង", "Time zone")}</span>
      <select value={zone} onChange={(e) => chooseZone(e.target.value)}>
        {ZONES.map(([k]) => (
          <option key={k} value={k}>
            {zoneName(t, zoneOf(k), now, k)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="econ">
      <div className="econbar">
        <div className="econtabs" ref={tabs}>
          <Segments<Period>
            label={t("រយៈពេល", "Period")}
            value={period}
            change={(v) => (v === "custom" ? range(days) : show(v))}
            choices={[
              ["today", t("ថ្ងៃនេះ", "Today")],
              ["tomorrow", t("ថ្ងៃស្អែក", "Tomorrow")],
              ["week", t("សប្ដាហ៍នេះ", "This week")],
              ["next", t("សប្ដាហ៍ក្រោយ", "Next week")],
              ["custom", t("ជ្រើសថ្ងៃ", "Custom range")],
            ]}
          />
        </div>
        <div className="econset">
          {zones}
          <label className="econpick">
            <span className="quiet">{t("ទៅកាន់ថ្ងៃ", "Go to date")}</span>
            <DayInput value={problem ? today : days[0]} change={(d) => !daysProblem([d, d]) && show([d, d])} />
          </label>
          <button type="button" className="outline icon" title={reload} aria-label={reload} onClick={() => setAgain((n) => n + 1)} disabled={loading}>
            <RefreshCw size={18} className={loading ? "spin" : ""} />
          </button>
        </div>
      </div>

      {period === "custom" && (
        <div className="econrange" role="group" aria-label={t("ជ្រើសថ្ងៃ", "Custom range")}>
          <label>
            {t("ចាប់ពី", "From")}
            <DayInput value={days[0]} change={(d) => range([d, days[1]])} />
          </label>
          <label>
            {t("ដល់", "To")}
            <DayInput value={days[1]} change={(d) => range([days[0], d])} />
          </label>
          {problem && (
            <p role="alert">
              {problem === "order"
                ? t("ថ្ងៃចុងក្រោយត្រូវនៅក្រោយថ្ងៃដំបូង", "The last day must not be before the first day")
                : problem === "long"
                  ? t(`ជ្រើសបានច្រើនបំផុត ${MAX_DAYS} ថ្ងៃ`, `Choose up to ${MAX_DAYS} days`)
                  : t("សូមជ្រើសថ្ងៃ", "Choose a date")}
            </p>
          )}
        </div>
      )}

      <div className="econfilters">
        <div className="finder">
          <Search size={18} />
          <input type="search" placeholder={t("ស្វែងរក (ឧ. GDP, FOMC, inflation)", "Search events (e.g. GDP, FOMC, inflation)")} aria-label={t("ស្វែងរកព្រឹត្តិការណ៍", "Search events")} value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        {phone ? (
          <button type="button" className={"outline filterbutton" + (count ? " on" : "")} aria-haspopup="dialog" onClick={() => setSheet(true)}>
            <SlidersHorizontal size={17} />
            {t("តម្រង", "Filters")}
            {count > 0 && <b>{count}</b>}
          </button>
        ) : (
          chips
        )}
      </div>

      {failed && (
        <p className="notice" role="alert">
          {t("មិនអាចផ្ទុកប្រតិទិនបាន", "The calendar could not be loaded")}: {failed}
          {data && ". " + t("កំពុងបង្ហាញទិន្នន័យដែលបានផ្ទុកមុន។", "What was loaded before is still shown.")}
        </p>
      )}
      {allFailed && <p className="notice">{t("ប្រភពទាំងអស់បរាជ័យ — នេះមិនមែនថ្ងៃគ្មានព្រឹត្តិការណ៍ទេ។", "Every source failed — this is not an empty day.")}</p>}
      {!allFailed && enabled.some((s) => s.stale) && <p className="notice">{t("ទិន្នន័យពីប្រភពខ្លះហួសសម័យ។ សូមមើល «ប្រភពទិន្នន័យ»។", "Data from some sources is out of date. See “Data sources”.")}</p>}

      <div className="econgrid">
        <div className="econmain">
          <NextEvent t={t} tz={tz} event={next} same={next ? wanted.filter((e) => !e.tentative && e.starts === next.starts).length - 1 : 0} known={!!data} filtered={filtered} open={setOpen} done={() => setAgain((n) => n + 1)} />

          <section className="block econlist" aria-busy={loading} aria-labelledby="econdays">
            <div className="econhead">
              <button type="button" className="outline icon" title={back} aria-label={back} disabled={!!problem} onClick={() => show(stepDays(days, -1))}>
                <ChevronLeft size={19} />
              </button>
              <h2 id="econdays">{problem ? t("ជ្រើសថ្ងៃ", "Custom range") : days[0] === days[1] ? dateName(t, days[0], "long") : `${dateName(t, days[0], "day")} – ${dateName(t, days[1], "day")} ${days[1].slice(0, 4)}`}</h2>
              <button type="button" className="outline icon" title={forward} aria-label={forward} disabled={!!problem} onClick={() => show(stepDays(days, 1))}>
                <ChevronRight size={19} />
              </button>
              <p>
                <span role="status">
                  {ready && (filtered ? t(`${shown.length} ក្នុងចំណោម ${total} ព្រឹត្តិការណ៍`, `${shown.length} of ${total} events`) : t(`${total} ព្រឹត្តិការណ៍`, total === 1 ? "1 event" : `${total} events`))}
                </span>
                {!!lastSync && (
                  <span>
                    {t("ធ្វើបច្ចុប្បន្នភាព ", "Updated ")}
                    {stamp(lastSync)}
                  </span>
                )}
              </p>
              {filtered && (
                <button type="button" className="btn-flat" onClick={clear}>
                  <X size={16} />
                  {t("សម្អាតតម្រង", "Clear filters")}
                </button>
              )}
              {changed && (
                <button
                  type="button"
                  className="btn-flat"
                  onClick={() => {
                    clear();
                    chooseZone(KH_TZ);
                    show("week");
                  }}
                >
                  {t("កំណត់ដើមវិញ", "Reset defaults")}
                </button>
              )}
            </div>
            {!problem && !ready && !failed && <Waiting t={t} rows={5} />}
            {ready && !!shown.length && (
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t("ម៉ោង", "Time")}</th>
                    <th scope="col">{t("រូបិយប័ណ្ណ", "Currency")}</th>
                    <th scope="col">{t("ព្រឹត្តិការណ៍", "Event")}</th>
                    <th scope="col">{t("កម្រិតសំខាន់", "Impact")}</th>
                    <th scope="col" className="num">
                      Actual
                    </th>
                    <th scope="col" className="num">
                      Forecast
                    </th>
                    <th scope="col" className="num">
                      Previous
                    </th>
                    <th scope="col">
                      <span className="quiet">{t("ព័ត៌មានលម្អិត", "Details")}</span>
                    </th>
                  </tr>
                </thead>
                {[...groups].map(([day, list]) => (
                  <tbody key={day}>
                    <tr className="econdate">
                      <th colSpan={8} scope="rowgroup">
                        <CalendarDays size={18} aria-hidden="true" />
                        {dateName(t, day, "long")}
                        {day === today && <em>{t("ថ្ងៃនេះ", "Today")}</em>}
                      </th>
                    </tr>
                    {list.map((e) => (
                      <Row key={e.id} t={t} e={e} tz={tz} now={now} open={() => setOpen(e)} />
                    ))}
                  </tbody>
                ))}
              </table>
            )}
            {ready && !shown.length && !allFailed && (
              <div className="econnone">
                <CalendarDays size={28} aria-hidden="true" />
                <b>{total ? t("គ្មានព្រឹត្តិការណ៍ត្រូវនឹងតម្រង", "No events match the filters") : t("គ្មានព្រឹត្តិការណ៍ពីប្រភពដែលបានភ្ជាប់សម្រាប់ពេលនេះ", "No events from the connected sources for this period")}</b>
                {noBls && <p>{t("កាលបរិច្ឆេទ CPI, PPI និងការងារ (NFP) មិនទាន់មានទេ ព្រោះកាលវិភាគ BLS មិនទាន់បានភ្ជាប់។ តួលេខចុងក្រោយមាននៅខាងក្រោម។", "CPI, PPI and jobs (NFP) dates are missing because the BLS schedule is not connected. Their latest figures are below.")}</p>}
              </div>
            )}
          </section>
        </div>

        <aside className="block econside" aria-labelledby="econhigh">
          <h2 id="econhigh">
            <Zap size={19} aria-hidden="true" />
            {t("ព្រឹត្តិការណ៍សំខាន់ខាងមុខ", "Upcoming high-impact events")}
          </h2>
          {!data && !failed && <Waiting t={t} rows={3} />}
          {data && !nextHigh(all, now).length && <p className="nothing">{t("គ្មានព្រឹត្តិការណ៍សំខាន់ក្នុង 45 ថ្ងៃខាងមុខ", "No high-impact events in the next 45 days")}</p>}
          <ul>
            {nextHigh(all, now).map((e) => (
              <li key={e.id}>
                <button type="button" onClick={() => setOpen(e)}>
                  <Flag currency={e.currency} size={28} />
                  <b title={e.title}>{e.title}</b>
                  <small>
                    {e.currency} · {dateName(t, eventDay(e, tz), "day")} · {e.tentative ? t("មិនទាន់កំណត់ម៉ោង", "Time not set") : zoneParts(e.starts, tz).time}
                  </small>
                  <Impact t={t} e={e} />
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {!!data?.latest.length && (
        <Fold title={t("តួលេខចុងក្រោយដែលបានចេញផ្សាយ", "Latest published figures")} side="BLS">
          <div className="figures">
            {data.latest.map((l) => (
              <a key={l.metric} href={l.url} target="_blank" rel="noopener noreferrer">
                <span>
                  {l.title} <small>{l.period}</small>
                </span>
                <b>{dash(l.value)}</b>
                <small>
                  Previous {dash(l.previous)}
                  {l.revisedFrom && ` (${t("កែប្រែពី", "revised from")} ${l.revisedFrom})`}
                </small>
              </a>
            ))}
          </div>
        </Fold>
      )}

      <Fold title={t("ប្រភពទិន្នន័យ", "Data sources")} side={lastSync ? t("ធ្វើសមកាលកម្ម ", "Synced ") + stamp(lastSync) : data && t("មិនទាន់ធ្វើសមកាលកម្ម", "Not synced yet")}>
        {data?.sources.map((s) => (
          <p key={s.id}>
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              {s.name}
            </a>{" "}
            ·{" "}
            {!s.enabled
              ? t("មិនទាន់កំណត់", "Not configured") + " — " + s.reason
              : s.lastOk
                ? (s.origin === "owner-import" ? t("នាំចូលដោយម្ចាស់ ", "Imported by owner ") : t("ធ្វើសមកាលកម្ម ", "Synced ")) + stamp(s.lastOk) + (s.stale ? " · " + t("ហួសសម័យ", "stale") : "")
                : t("មិនទាន់ទទួលបាន", "Not received yet")}
            {s.error && (
              <span className="neg">
                {" "}
                · {t("កំហុស", "error")}: {s.error}
              </span>
            )}
          </p>
        ))}
        <p>
          {t(
            `ប្រភពទាំងនេះមានតែសហរដ្ឋអាមេរិក (USD)។ Forecast បង្ហាញ «—» ព្រោះមិនមានប្រភពមានអាជ្ញាប័ណ្ណ។ កម្រិតសំខាន់ជាចំណាត់ថ្នាក់របស់ ${BRAND}។ មិនមែនជាសញ្ញាជួញដូរទេ។ Forex Factory មិនត្រូវបានភ្ជាប់ទេ ដោយសារមិនមានការអនុញ្ញាតជាលាយលក្ខណ៍អក្សរ។`,
            `These sources cover the United States (USD) only. Forecast shows “—” because there is no licensed consensus source. Importance is a ${BRAND} classification. Nothing here is a trading signal. Forex Factory is not connected: there is no written permission.`,
          )}
        </p>
        <div className="sheetactions">
          <a className="outline" href="https://www.forexfactory.com/calendar" target="_blank" rel="noopener noreferrer">
            <ExternalLink size={16} />
            {t("បើក Forex Factory", "Open Forex Factory")}
          </a>
          {data?.canImport && (
            <>
              <button type="button" className="outline" onClick={() => file.current?.click()}>
                <FileUp size={16} />
                {t("នាំចូលកាលវិភាគ BLS (.ics)", "Import BLS schedule (.ics)")}
              </button>
              <input ref={file} type="file" accept=".ics,text/calendar" hidden onChange={(e) => importIcs(e.target.files?.[0])} />
            </>
          )}
          {note && <small role="status">{note}</small>}
        </div>
      </Fold>

      {phone && sheet && (
        <Modal sheet title={t("តម្រង", "Filters")} close={() => setSheet(false)}>
          {chips}
          <div className="econdone">
            <button type="button" className="outline" disabled={!count} onClick={() => narrow({ impact: [], currency: [] })}>
              {t("សម្អាតតម្រង", "Clear filters")}
            </button>
            <button type="button" className="primary" onClick={() => setSheet(false)}>
              {t(`បង្ហាញ ${shown.length} ព្រឹត្តិការណ៍`, `Show ${shown.length} events`)}
            </button>
          </div>
        </Modal>
      )}
      {open && <EconDetails t={t} e={all.find((e) => e.id === open.id) ?? open} tz={tz} now={now} latest={data?.latest ?? []} close={() => setOpen(null)} />}
    </div>
  );
}

/** A date field that waits for a whole date, so typing a year does not jump through the years before it. */
function DayInput({ value, change }: { value: string; change: (day: string) => void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <input
      type="date"
      min="2000-01-01"
      max="2099-12-31"
      value={draft}
      onChange={(e) => {
        setDraft(e.target.value);
        if (/^20\d{2}-/.test(e.target.value)) change(e.target.value);
      }}
      onBlur={() => setDraft(value)}
    />
  );
}

function Row({ t, e, tz, now, open }: { t: T; e: EconEvent; tz: string; now: number; open: () => void }) {
  const state = stateOf(e, now);
  return (
    <tr className={"econrow " + state}>
      <td className="clock">{e.tentative ? "—" : zoneParts(e.starts, tz).time}</td>
      <td className="cur">
        <Flag currency={e.currency} size={24} />
        {e.currency}
      </td>
      <td className="what">
        {/* The button covers the whole row (econ.css), so a press anywhere opens the details. */}
        <button type="button" aria-haspopup="dialog" onClick={open}>
          <b title={e.title}>{e.title}</b>
          <small>
            <em className={state}>{stateName(t)[state]}</em> · {e.sourceName}
          </small>
        </button>
      </td>
      <td className="imp">
        <Impact t={t} e={e} />
      </td>
      <td className="num" data-label="Actual">
        <Actual t={t} e={e} />
      </td>
      <td className="num" data-label="Forecast">
        {dash(e.forecast)}
      </td>
      <td className="num" data-label="Previous">
        {dash(e.previous)}
        {e.revisedFrom && (
          <small>
            {t("ពី", "from")} {e.revisedFrom}
          </small>
        )}
      </td>
      <td className="go">
        <ChevronRight size={19} aria-hidden="true" />
      </td>
    </tr>
  );
}

function NextEvent({ t, tz, event: e, same, known, filtered, open, done }: { t: T; tz: string; event?: EconEvent; same: number; known: boolean; filtered: boolean; open: (e: EconEvent) => void; done: () => void }) {
  const box = (children: ReactNode) => (
    <section className="econnext" aria-label={t("ព្រឹត្តិការណ៍បន្ទាប់", "Next event")}>
      <strong>{t("ព្រឹត្តិការណ៍បន្ទាប់", "Next event")}</strong>
      {children}
    </section>
  );
  if (!e)
    return box(
      <p>{!known ? t("កំពុងផ្ទុក…", "Loading…") : filtered ? t("គ្មានព្រឹត្តិការណ៍ខាងមុខត្រូវនឹងតម្រងក្នុង 45 ថ្ងៃ", "No event in the next 45 days matches the filters") : t("គ្មានព្រឹត្តិការណ៍មានម៉ោងកំណត់ក្នុង 45 ថ្ងៃខាងមុខ", "No event with a set time in the next 45 days")}</p>,
    );
  const country = COUNTRIES[e.currency];
  return box(
    <>
      <Flag currency={e.currency} size={46} />
      <button type="button" className="what" aria-haspopup="dialog" onClick={() => open(e)}>
        <b title={e.title}>{e.title}</b>
        <small>
          {e.currency}
          {country && " · " + t(country[1], country[2])} · {dateName(t, eventDay(e, tz))}, {zoneParts(e.starts, tz).time}
          {same > 0 && " · " + t(`និង ${same} ទៀតម៉ោងដូចគ្នា`, `+${same} at the same time`)}
        </small>
      </button>
      <Impact t={t} e={e} full />
      <div className="left">
        <small>
          <Clock size={15} aria-hidden="true" />
          {t("ចាប់ផ្ដើមក្នុង", "Starts in")}
        </small>
        <Left key={e.starts} t={t} to={e.starts} done={done} />
      </div>
    </>,
  );
}

/** "01d 21h 40m 25s". Only this is drawn again each second. */
function Left({ t, to, done }: { t: T; to: number; done: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const over = now >= to;
  useEffect(() => {
    if (over) return done();
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [over]);
  const units = [t("ថ្ងៃ", "d"), t("ម៉ោង", "h"), t("នាទី", "m"), t("វិ", "s")];
  return (
    <b role="timer">
      {timeLeft(to - now).map((n, i) => (
        <span key={i}>
          {n}
          <i>{units[i]}</i>
        </span>
      ))}
    </b>
  );
}
