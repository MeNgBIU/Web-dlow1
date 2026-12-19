"use client";
import { CalendarClock, ChevronLeft, ChevronRight, ExternalLink, FileUp, Info, RefreshCw, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, khDayStart, khParts, khWeekStart } from "@/lib/time";
import type { T } from "./ui";

type Event = {
  id: string;
  source: string;
  sourceName: string;
  kind: string;
  title: string;
  currency: string;
  impact: "high" | "medium" | "low";
  starts: number;
  tentative: boolean;
  sourceLocal: string;
  refPeriod: string | null;
  actual: string | null;
  forecast: string | null;
  previous: string | null;
  revisedFrom: string | null;
  url: string;
};
type Source = { id: string; name: string; url: string; enabled: boolean; reason: string | null; origin: string | null; lastOk: number | null; lastTry: number | null; error: string | null; stale: boolean; count: number };
type Latest = { metric: string; title: string; period: string; value: string | null; previous: string | null; revisedFrom: string | null; series: string; url: string };
type Range = "today" | "tomorrow" | "week";

const DAY = 864e5;
const dash = (v: string | null) => v ?? "—";

/** Economic calendar from official sources, shown in Cambodia time (UTC+7). No signals, no invented values. */
export default function EconCalendar({ t }: { t: T }) {
  const [range, setRange] = useState<Range>("today");
  const [week, setWeek] = useState(0);
  const [impact, setImpact] = useState("all");
  const [currency, setCurrency] = useState("all");
  const [query, setQuery] = useState("");
  const [data, setData] = useState<{ events: Event[]; sources: Source[]; latest: Latest[]; canImport: boolean; now: number } | null>(null);
  const [failed, setFailed] = useState("");
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(0);
  const [note, setNote] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const [from, to] = useMemo(() => {
    const today = khDayStart(khParts(Date.now()).date);
    if (range === "today") return [today, today + DAY];
    if (range === "tomorrow") return [today + DAY, today + 2 * DAY];
    const start = khDayStart(khWeekStart(addDays(khParts(Date.now()).date, week * 7)));
    return [start, start + 7 * DAY];
  }, [range, week]);

  async function load(signal?: AbortSignal) {
    setLoading(true);
    try {
      // Always ask from now to the end of the view as well, for the countdown to the next release.
      const r = await fetch(`/api/econ?from=${Math.min(from, Date.now() - DAY)}&to=${Math.max(to, Date.now() + 14 * DAY)}`, { cache: "no-store", signal });
      if (!r.ok) throw Error("HTTP " + r.status);
      setData(await r.json());
      setFailed("");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setFailed(String((e as Error).message));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    const ctl = new AbortController();
    load(ctl.signal);
    const id = setInterval(() => load(ctl.signal), 5 * 60e3);
    return () => (ctl.abort(), clearInterval(id));
  }, [from, to]);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const all = data?.events || [];
  const shown = all.filter(
    (e) =>
      e.starts >= from &&
      e.starts < to &&
      (impact === "all" || e.impact === impact) &&
      (currency === "all" || e.currency === currency) &&
      (e.title + " " + e.sourceName).toLowerCase().includes(query.toLowerCase().trim()),
  );
  const next = all.find((e) => !e.tentative && e.starts > now);
  const left = next ? next.starts - now : 0;
  const countdown = next
    ? `${Math.floor(left / DAY) ? Math.floor(left / DAY) + t("ថ្ងៃ ", "d ") : ""}${String(Math.floor((left % DAY) / 36e5)).padStart(2, "0")}:${String(Math.floor((left % 36e5) / 6e4)).padStart(2, "0")}:${String(Math.floor((left % 6e4) / 1e3)).padStart(2, "0")}`
    : "";
  const currencies = [...new Set(all.map((e) => e.currency))];
  const lastSync = Math.max(0, ...(data?.sources || []).map((s) => s.lastOk || 0));
  const anyStale = (data?.sources || []).some((s) => s.enabled && s.stale);
  const allFailed = !!data && data.sources.filter((s) => s.enabled).every((s) => !s.lastOk && s.error);
  const stamp = (ms: number) => {
    const p = khParts(ms);
    return p.date + " " + p.time;
  };
  const impactLabel = { high: t("ខ្ពស់", "High"), medium: t("មធ្យម", "Medium"), low: t("ទាប", "Low") };

  async function importIcs(f: File | undefined) {
    if (!f) return;
    setNote("");
    const r = await fetch("/api/econ", { method: "POST", headers: { "Content-Type": "text/calendar", "X-Angkor": "econ-import" }, body: await f.text() });
    const j = await r.json().catch(() => ({}));
    setNote(r.ok ? t(`បាននាំចូល ${j.imported} ព្រឹត្តិការណ៍ BLS`, `Imported ${j.imported} BLS events`) : j.error || "failed");
    if (file.current) file.current.value = "";
    load();
  }

  let lastDate = "";
  return (
    <div className="econ">
      <div className="econbar">
        <div className="mode">
          {(["today", "tomorrow", "week"] as Range[]).map((r) => (
            <button key={r} className={range === r ? "chosen" : ""} onClick={() => (setRange(r), setWeek(0))}>
              {{ today: t("ថ្ងៃនេះ", "Today"), tomorrow: t("ថ្ងៃស្អែក", "Tomorrow"), week: t("សប្ដាហ៍នេះ", "This Week") }[r]}
            </button>
          ))}
        </div>
        <span className="weeknav">
        <button className="ic" title={t("សប្ដាហ៍មុន", "Previous week")} onClick={() => (setRange("week"), setWeek(week - 1))}>
          <ChevronLeft />
        </button>
        <button className="ic" title={t("សប្ដាហ៍បន្ទាប់", "Next week")} onClick={() => (setRange("week"), setWeek(week + 1))}>
          <ChevronRight />
        </button>
        {range === "week" && week !== 0 && (
          <small>
            {khParts(from).date} – {khParts(to - 1).date}
          </small>
        )}
        </span>
        <select value={currency} onChange={(e) => setCurrency(e.target.value)} aria-label={t("រូបិយប័ណ្ណ", "Currency")}>
          <option value="all">{t("រូបិយប័ណ្ណទាំងអស់", "All currencies")}</option>
          {currencies.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select value={impact} onChange={(e) => setImpact(e.target.value)} aria-label={t("កម្រិតសំខាន់", "Importance")}>
          <option value="all">{t("គ្រប់កម្រិត", "All importance")}</option>
          <option value="high">{impactLabel.high}</option>
          <option value="medium">{impactLabel.medium}</option>
          <option value="low">{impactLabel.low}</option>
        </select>
        <div className="finder">
          <Search size={17} />
          <input type="search" placeholder={t("ស្វែងរកព្រឹត្តិការណ៍…", "Search events…")} value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      <div className="econhead">
        {next ? (
          <span className="next">
            <CalendarClock size={17} />
            {t("ចេញផ្សាយបន្ទាប់", "Next release")}: <b>{next.title}</b> · {stamp(next.starts)} · <b className="countdown">{countdown}</b>
          </span>
        ) : (
          <span className="next">{data ? t("មិនមានការចេញផ្សាយកំណត់ពេលក្នុង 14 ថ្ងៃខាងមុខ", "No timed release in the next 14 days") : ""}</span>
        )}
        <div className="grow" />
        <small className={anyStale ? "neg" : ""}>
          {t("ម៉ោងកម្ពុជា (UTC+7)", "Cambodia time (UTC+7)")} ·{" "}
          {lastSync ? t("ធ្វើសមកាលកម្មចុងក្រោយ ", "Last sync ") + stamp(lastSync) : t("មិនទាន់ធ្វើសមកាលកម្ម", "Not synced yet")}
          {anyStale && " · " + t("ទិន្នន័យខ្លះហួសសម័យ", "some data is stale")}
        </small>
        <button className="ic" title={t("ផ្ទុកឡើងវិញ", "Reload")} onClick={() => load()} disabled={loading}>
          <RefreshCw className={loading ? "spin" : ""} />
        </button>
      </div>

      {failed && <div className="warning">{t("មិនអាចផ្ទុកប្រតិទិនបាន", "The calendar could not be loaded")}: {failed}</div>}
      {allFailed && <div className="warning">{t("ប្រភពទាំងអស់បរាជ័យ — នេះមិនមែនថ្ងៃគ្មានព្រឹត្តិការណ៍ទេ។", "Every source failed — this is not an empty day.")}</div>}

      <div className="econtable" role="table">
        <div className="econrow head" role="row">
          <span>{t("ម៉ោង (កម្ពុជា)", "Time (Cambodia)")}</span>
          <span>{t("រូបិយប័ណ្ណ", "Cur.")}</span>
          <span>{t("កម្រិត", "Impact")}</span>
          <span>{t("ព្រឹត្តិការណ៍", "Event")}</span>
          <span>Actual</span>
          <span>Forecast</span>
          <span>Previous</span>
          <span>{t("ប្រភព", "Source")}</span>
        </div>
        {data &&
          shown.map((e) => {
            const p = khParts(e.starts);
            const day = p.date !== lastDate ? (lastDate = p.date) : "";
            return (
              <div key={e.id} className={"econrow " + (e.starts <= now && !e.tentative ? "past" : "")} role="row">
                <span className="when">
                  {day && <b>{new Date(e.starts).toLocaleDateString(t("km-KH", "en-GB"), { timeZone: "Asia/Phnom_Penh", weekday: "short", day: "numeric", month: "short" })}</b>}
                  <span title={t("ម៉ោងប្រភព ", "Source time ") + e.sourceLocal + " (New York)"}>{e.tentative ? t("មិនទាន់កំណត់ម៉ោង", "Tentative") : p.time}</span>
                </span>
                <span className="cur">{e.currency}</span>
                <span className={"impact " + e.impact} title={t("ចំណាត់ថ្នាក់ Angkor (មិនមែនពីប្រភពមានអាជ្ញាប័ណ្ណ)", "Angkor classification (not from a licensed source)")}>
                  <i />
                  {impactLabel[e.impact]}
                </span>
                <span className="title">
                  {e.title}
                  {e.refPeriod && <small> · {e.refPeriod}</small>}
                </span>
                <span className="num" data-label="Actual">
                  {dash(e.actual)}
                </span>
                <span className="num" data-label="Forecast">
                  {dash(e.forecast)}
                </span>
                <span className="num" data-label="Previous" title={e.revisedFrom ? t("កែប្រែពី ", "Revised from ") + e.revisedFrom : ""}>
                  {dash(e.previous)}
                  {e.revisedFrom && <sup>r</sup>}
                </span>
                <a className="src" href={e.url} target="_blank" rel="noopener noreferrer">
                  {e.sourceName}
                  <ExternalLink size={13} />
                </a>
              </div>
            );
          })}
        {data && !shown.length && !allFailed && (
          <div className="econempty">
            {all.some((e) => e.starts >= from && e.starts < to)
              ? t("គ្មានព្រឹត្តិការណ៍ត្រូវនឹងតម្រង", "No events match the filters")
              : t("គ្មានព្រឹត្តិការណ៍ពីប្រភពដែលបានភ្ជាប់សម្រាប់ពេលនេះ", "No events from the connected sources for this period")}
          </div>
        )}
        {!data && !failed && <div className="econempty">{t("កំពុងផ្ទុក…", "Loading…")}</div>}
      </div>

      {!!data?.latest.length && (
        <section className="econlatest">
          <h3>{t("តួលេខចុងក្រោយដែលបានចេញផ្សាយ (BLS)", "Latest published figures (BLS)")}</h3>
          <div>
            {data.latest.map((l) => (
              <a key={l.metric} href={l.url} target="_blank" rel="noopener noreferrer">
                <small>
                  {l.title} · {l.period}
                </small>
                <b>{dash(l.value)}</b>
                <small>
                  Previous {dash(l.previous)}
                  {l.revisedFrom && ` (${t("កែប្រែពី", "revised from")} ${l.revisedFrom})`}
                </small>
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="econsources">
        <h3>{t("ប្រភពទិន្នន័យ", "Data sources")}</h3>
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
            {s.error && <span className="neg"> · {t("កំហុស", "error")}: {s.error}</span>}
          </p>
        ))}
        {data?.canImport && (
          <p>
            <label className="outline">
              <FileUp size={16} />
              {t("នាំចូលកាលវិភាគ BLS (.ics)", "Import BLS schedule (.ics)")}
              <input ref={file} type="file" accept=".ics,text/calendar" hidden onChange={(e) => importIcs(e.target.files?.[0])} />
            </label>{" "}
            {note && <small>{note}</small>}
          </p>
        )}
        <p className="muted">
          <Info size={14} />{" "}
          {t(
            "Forex Factory មិនត្រូវបានភ្ជាប់ទេ ដោយសារមិនមានការអនុញ្ញាតជាលាយលក្ខណ៍អក្សរ — ប្រើប៊ូតុង «បើក Forex Factory»។ Forecast បង្ហាញ «—» ព្រោះមិនមានប្រភពមានអាជ្ញាប័ណ្ណ។ កម្រិតសំខាន់ជាចំណាត់ថ្នាក់របស់ Angkor។ មិនមែនជាសញ្ញាជួញដូរទេ។",
            "Forex Factory is not connected: there is no written permission — use the “Open Forex Factory” button. Forecast shows “—” because there is no licensed consensus source. Importance is an Angkor classification. Nothing here is a trading signal.",
          )}
        </p>
      </section>
    </div>
  );
}
