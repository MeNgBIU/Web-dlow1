"use client";
import { ChevronDown, ChevronLeft, ChevronRight, ExternalLink, FileUp, RefreshCw, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BRAND } from "@/lib/brand";
import { askFor, COUNTRIES, viewRange, type EconEvent, type EconView } from "@/lib/newsView";
import { addDays, khParts } from "@/lib/time";
import { Chips, Countdown, dayName, Fold, Segments, useFilters, Waiting } from "./Parts";
import type { T } from "./ui";

type Source = { id: string; name: string; url: string; enabled: boolean; reason: string | null; origin: string | null; lastOk: number | null; lastTry: number | null; error: string | null; stale: boolean; count: number };
type Latest = { metric: string; title: string; period: string; value: string | null; previous: string | null; revisedFrom: string | null; series: string; url: string };
type Answer = { events: EconEvent[]; sources: Source[]; latest: Latest[]; canImport: boolean; now: number };

const DAY = 864e5;
const dash = (v: string | null) => v ?? "—";
const stamp = (ms: number) => khParts(ms).date + " " + khParts(ms).time;

/** Economic calendar from official sources, shown in Cambodia time (UTC+7). No signals, no invented values. */
export default function EconCalendar({ t, start }: { t: T; start?: EconEvent | null }) {
  const today = khParts(Date.now()).date;
  const [view, setView] = useState<EconView>(start ? "date" : "today");
  const [week, setWeek] = useState(0);
  const [date, setDate] = useState(start ? khParts(start.starts).date : today);
  const [open, setOpen] = useState(start?.id || "");
  const [impact, setImpact] = useState<string[]>([]);
  const [currency, setCurrency] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [data, setData] = useState<Answer | null>(null);
  const [covered, setCovered] = useState<[number, number][]>([]); // the periods the events on the page belong to
  const [failed, setFailed] = useState("");
  const [loading, setLoading] = useState(false);
  const [again, setAgain] = useState(0);
  const [note, setNote] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const range = viewRange(view, today, week, date);
  const [from, to] = range || [0, 0];

  useEffect(() => {
    if (!from) return;
    const ctl = new AbortController();
    async function load() {
      setLoading(true);
      try {
        const parts = askFor([from, to], Date.now());
        const answers: Answer[] = await Promise.all(
          parts.map(async ([a, b]) => {
            const r = await fetch(`/api/econ?from=${a}&to=${b}`, { cache: "no-store", signal: ctl.signal });
            if (!r.ok) throw Error("HTTP " + r.status);
            return r.json();
          }),
        );
        const events = new Map(answers.flatMap((a) => a.events).map((e) => [e.id, e]));
        setData({ ...answers[0], events: [...events.values()].sort((a, b) => a.starts - b.starts) });
        setCovered(parts);
        setFailed("");
      } catch (e) {
        if (!ctl.signal.aborted) setFailed(String((e as Error).message));
      } finally {
        if (!ctl.signal.aborted) setLoading(false);
      }
    }
    load();
    const id = setInterval(load, 5 * 60e3);
    return () => {
      ctl.abort();
      clearInterval(id);
    };
  }, [from, to, again]);

  const now = Date.now();
  const all = data?.events || [];
  const ready = !!range && covered.some(([a, b]) => a <= from && b >= to); // until then the period is unknown, not empty
  const inView = all.filter((e) => e.starts >= from && e.starts < to);
  const shown = inView.filter(
    (e) =>
      (!impact.length || impact.includes(e.impact)) &&
      (!currency.length || currency.includes(e.currency)) &&
      (e.title + " " + e.sourceName).toLowerCase().includes(query.toLowerCase().trim()),
  );
  const next = all.find((e) => !e.tentative && e.starts > now);
  const currencies = [...new Set([...all.map((e) => e.currency), ...currency])].sort();
  const enabled = (data?.sources || []).filter((s) => s.enabled);
  const lastSync = Math.max(0, ...(data?.sources || []).map((s) => s.lastOk || 0));
  const allFailed = !!data && enabled.every((s) => !s.lastOk && s.error);
  const level = { high: t("ខ្ពស់", "High"), medium: t("មធ្យម", "Medium"), low: t("ទាប", "Low") };
  const filters = useFilters(t, currency.length + impact.length + (query.trim() ? 1 : 0), () => {
    setCurrency([]);
    setImpact([]);
    setQuery("");
  });
  const steps = view === "week" || view === "date";
  const step = (n: number) => (view === "week" ? setWeek(week + n) : setDate(addDays(date, n)));
  const back = view === "week" ? t("សប្ដាហ៍មុន", "Previous week") : t("ថ្ងៃមុន", "Previous day");
  const forward = view === "week" ? t("សប្ដាហ៍បន្ទាប់", "Next week") : t("ថ្ងៃបន្ទាប់", "Next day");
  const reload = t("ផ្ទុកឡើងវិញ", "Reload");

  async function importIcs(f: File | undefined) {
    if (!f) return;
    setNote("");
    const r = await fetch("/api/econ", { method: "POST", headers: { "Content-Type": "text/calendar", "X-Angkor": "econ-import" }, body: await f.text() });
    const j = await r.json().catch(() => ({}));
    setNote(r.ok ? t(`បាននាំចូល ${j.imported} ព្រឹត្តិការណ៍ BLS`, `Imported ${j.imported} BLS events`) : j.error || "failed");
    if (file.current) file.current.value = "";
    setAgain((n) => n + 1);
  }

  const days = new Map<string, EconEvent[]>();
  for (const e of shown) {
    const d = khParts(e.starts).date;
    days.set(d, [...(days.get(d) || []), e]);
  }

  return (
    <div className="econ">
      <div className="blockhead">
        <Segments
          label={t("រយៈពេល", "Period")}
          value={view}
          change={(v) => {
            setView(v);
            setWeek(0);
          }}
          choices={[
            ["today", t("ថ្ងៃនេះ", "Today")],
            ["tomorrow", t("ថ្ងៃស្អែក", "Tomorrow")],
            ["week", t("សប្ដាហ៍នេះ", "This Week")],
            ["date", t("ជ្រើសថ្ងៃ", "Custom Date")],
          ]}
        />
        <div className="grow" />
        {filters.button}
        <button className="ic" title={reload} aria-label={reload} onClick={() => setAgain((n) => n + 1)} disabled={loading}>
          <RefreshCw className={loading ? "spin" : ""} />
        </button>
      </div>
      {filters.panel(
        <>
          <div className="finder">
            <Search size={17} />
            <input type="search" placeholder={t("ស្វែងរកព្រឹត្តិការណ៍…", "Search events…")} aria-label={t("ស្វែងរកព្រឹត្តិការណ៍", "Search events")} value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <Chips
            label={t("កម្រិតសំខាន់", "Impact")}
            chosen={impact}
            change={setImpact}
            choices={(["high", "medium", "low"] as const).map((k) => [
              k,
              <span key={k} className={"impact " + k}>
                <i />
                {level[k]}
              </span>,
            ])}
          />
          {!!currencies.length && <Chips label={t("រូបិយប័ណ្ណ", "Currency")} chosen={currency} change={setCurrency} choices={currencies.map((c) => [c, c])} />}
        </>,
      )}

      <div className="econday">
        {steps && (
          <button className="ic" title={back} aria-label={back} disabled={!range} onClick={() => step(-1)}>
            <ChevronLeft />
          </button>
        )}
        {view === "date" ? (
          <input type="date" aria-label={t("ជ្រើសថ្ងៃ", "Custom date")} value={date} onChange={(e) => setDate(e.target.value)} />
        ) : (
          <h2>{view === "week" ? dayName(t, from, "day") + " – " + dayName(t, to - 1, "day") : dayName(t, from, "long")}</h2>
        )}
        {steps && (
          <button className="ic" title={forward} aria-label={forward} disabled={!range} onClick={() => step(1)}>
            <ChevronRight />
          </button>
        )}
        <div className="grow" />
        <small>{t("ម៉ោងកម្ពុជា (UTC+7)", "Cambodia time (UTC+7)")}</small>
      </div>

      {failed && (
        <p className="notice" role="alert">
          {t("មិនអាចផ្ទុកប្រតិទិនបាន", "The calendar could not be loaded")}: {failed}
        </p>
      )}
      {allFailed && <p className="notice">{t("ប្រភពទាំងអស់បរាជ័យ — នេះមិនមែនថ្ងៃគ្មានព្រឹត្តិការណ៍ទេ។", "Every source failed — this is not an empty day.")}</p>}
      {!allFailed && enabled.some((s) => s.stale) && <p className="notice">{t("ទិន្នន័យពីប្រភពខ្លះហួសសម័យ។ សូមមើល «ប្រភពទិន្នន័យ»។", "Data from some sources is out of date. See “Data sources”.")}</p>}

      <section className="block events" aria-busy={loading}>
        {range && !ready && !failed && <Waiting t={t} rows={3} />}
        {ready && !!shown.length && (
          <div className="eventrow head" aria-hidden="true">
            <span>{t("ម៉ោង", "Time")}</span>
            <span>{t("ប្រទេស", "Country")}</span>
            <span>{t("ព្រឹត្តិការណ៍", "Event")}</span>
            <span>Actual</span>
            <span>Forecast</span>
            <span>Previous</span>
          </div>
        )}
        {ready &&
          [...days].map(([day, list]) => (
            <div key={day}>
              {view === "week" && <h3 className="dayline">{dayName(t, list[0].starts, "long")}</h3>}
              {list.map((e) => (
                <EventRow key={e.id} t={t} e={e} level={level[e.impact]} past={e.starts <= now && !e.tentative} open={open === e.id} toggle={() => setOpen(open === e.id ? "" : e.id)} />
              ))}
            </div>
          ))}
        {ready && !shown.length && !allFailed && (
          <p className="nothing">
            {inView.length ? t("គ្មានព្រឹត្តិការណ៍ត្រូវនឹងតម្រង", "No events match the filters") : t("គ្មានព្រឹត្តិការណ៍ពីប្រភពដែលបានភ្ជាប់សម្រាប់ពេលនេះ", "No events from the connected sources for this period")}
          </p>
        )}
        {!range && <p className="nothing">{t("សូមជ្រើសថ្ងៃ", "Choose a date")}</p>}
      </section>

      {next && !shown.includes(next) && (
        <button
          type="button"
          className="nextrelease"
          onClick={() => {
            setDate(khParts(next.starts).date);
            setView("date");
            setOpen(next.id);
          }}
        >
          <span>
            <small>
              {t("ចេញផ្សាយបន្ទាប់", "Next release")} · {dayName(t, next.starts)} {khParts(next.starts).time}
            </small>
            <b>{next.title}</b>
          </span>
          <Countdown t={t} to={next.starts} done={() => setAgain((n) => n + 1)} />
        </button>
      )}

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
            `Forecast បង្ហាញ «—» ព្រោះមិនមានប្រភពមានអាជ្ញាប័ណ្ណ។ កម្រិតសំខាន់ជាចំណាត់ថ្នាក់របស់ ${BRAND}។ មិនមែនជាសញ្ញាជួញដូរទេ។ Forex Factory មិនត្រូវបានភ្ជាប់ទេ ដោយសារមិនមានការអនុញ្ញាតជាលាយលក្ខណ៍អក្សរ។`,
            `Forecast shows “—” because there is no licensed consensus source. Importance is a ${BRAND} classification. Nothing here is a trading signal. Forex Factory is not connected: there is no written permission.`,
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
    </div>
  );
}

/** One release. The row opens to show where the figures come from. */
function EventRow({ t, e, level, past, open, toggle }: { t: T; e: EconEvent; level: string; past: boolean; open: boolean; toggle: () => void }) {
  const country = COUNTRIES[e.currency];
  return (
    <div className={"event" + (past ? " past" : "") + (open ? " open" : "")}>
      <button type="button" className="eventrow" aria-expanded={open} onClick={toggle}>
        <span className="when">{e.tentative ? t("មិនទាន់កំណត់", "Not set") : khParts(e.starts).time}</span>
        <span className="country">
          {country && <img src={`/flags/${country[0]}.svg`} alt="" width={22} height={22} />}
          <span>
            {e.currency}
            {country && <small>{t(country[1], country[2])}</small>}
          </span>
        </span>
        <span className="what">
          <b>{e.title}</b>
          <small className={"impact " + e.impact}>
            <i />
            {level}
            {e.refPeriod && " · " + e.refPeriod}
          </small>
        </span>
        <span className="num" data-label="Actual">
          {dash(e.actual)}
        </span>
        <span className="num" data-label="Forecast">
          {dash(e.forecast)}
        </span>
        <span className="num" data-label="Previous">
          {dash(e.previous)}
          {e.revisedFrom && <sup>r</sup>}
        </span>
        <ChevronDown size={18} />
      </button>
      {open && (
        <div className="eventmore">
          <dl className="facts">
            <div>
              <dt>{t("ពេលចេញផ្សាយ", "Release time")}</dt>
              <dd>
                {dayName(t, e.starts, "long")}
                {!e.tentative && ", " + khParts(e.starts).time + " (UTC+7)"}
              </dd>
            </div>
            <div>
              <dt>{t("ម៉ោងប្រភព", "Source time")}</dt>
              <dd>{e.sourceLocal} (New York)</dd>
            </div>
            {e.refPeriod && (
              <div>
                <dt>{t("សម្រាប់រយៈពេល", "Reference period")}</dt>
                <dd>{e.refPeriod}</dd>
              </div>
            )}
            <div>
              <dt>{t("កម្រិតសំខាន់", "Impact")}</dt>
              <dd>
                {level} <small>({t("ចំណាត់ថ្នាក់ " + BRAND, BRAND + " classification")})</small>
              </dd>
            </div>
            {e.revisedFrom && (
              <div>
                <dt>{t("Previous កែប្រែពី", "Previous revised from")}</dt>
                <dd>{e.revisedFrom}</dd>
              </div>
            )}
          </dl>
          <a className="outline" href={e.url} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={16} />
            {t("មើលនៅ", "Open at")} {e.sourceName}
          </a>
        </div>
      )}
    </div>
  );
}
