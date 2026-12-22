"use client";
import { ArrowRight, CalendarDays, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { COUNTRIES, type EconEvent } from "@/lib/newsView";
import { eventDay, zoneName } from "@/lib/econView";
import { zoneParts } from "@/lib/time";
import { Countdown, dateName, eventZone, Waiting } from "./Parts";
import type { T } from "./ui";

/** The next releases from the official calendars, read again every five minutes. Null until they are known. */
export function useUpcoming(count: number) {
  const [events, setEvents] = useState<EconEvent[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [again, setAgain] = useState(0);
  useEffect(() => {
    const ctl = new AbortController();
    async function get() {
      try {
        const r = await fetch(`/api/econ?from=${Date.now()}&to=${Date.now() + 14 * 864e5}`, { cache: "no-store", signal: ctl.signal });
        if (!r.ok) throw Error();
        setEvents((await r.json()).events);
        setFailed(false);
      } catch {
        if (!ctl.signal.aborted) setFailed(true);
      }
    }
    get();
    const id = setInterval(get, 3e5);
    return () => {
      ctl.abort();
      clearInterval(id);
    };
  }, [again]);
  return { next: events?.filter((e) => e.starts > Date.now()).slice(0, count) ?? null, failed, again: () => setAgain((n) => n + 1) };
}

export const impactName = (t: T) => ({ high: t("ខ្ពស់", "High"), medium: t("មធ្យម", "Medium"), low: t("ទាប", "Low") });

/** The next four releases, beside the news: date and time in Cambodia, flag, name, currency and impact. */
export default function Upcoming({ t, open }: { t: T; open: (e?: EconEvent) => void }) {
  const { next, failed, again } = useUpcoming(4);
  const first = next?.find((e) => !e.tentative);
  const level = impactName(t);
  const tz = eventZone();
  return (
    <section className="block newsevents" aria-labelledby="upcoming">
      <div className="blockhead">
        <h2 id="upcoming">{t("ព្រឹត្តិការណ៍សេដ្ឋកិច្ចខាងមុខ", "Upcoming economic events")}</h2>
      </div>
      {!next && !failed && <Waiting t={t} rows={3} />}
      {!next && failed && (
        <p className="notice" role="status">
          {t("មិនអាចផ្ទុកប្រតិទិនបាន", "The calendar could not be loaded")}
        </p>
      )}
      {first && (
        <p className="nextline">
          <Clock size={16} />
          <span>
            {t("ចេញផ្សាយបន្ទាប់ក្នុង", "Next release in")} <Countdown t={t} to={first.starts} done={again} />
          </span>
        </p>
      )}
      {!!next?.length && (
        <ul className="eventlist">
          {next.map((e) => (
            <li key={e.id}>
              <button type="button" className="nevent" onClick={() => open(e)}>
                <span className="when">
                  <b>{dateName(t, eventDay(e, tz), "day")}</b>
                  <small>{e.tentative ? t("មិនទាន់កំណត់", "Time not set") : zoneParts(e.starts, tz).time}</small>
                </span>
                {COUNTRIES[e.currency] ? <img src={`/flags/${COUNTRIES[e.currency][0]}.svg`} alt="" width={28} height={28} decoding="async" /> : <i className="noflag" />}
                <span className="what">
                  <b>{e.title}</b>
                  <small>
                    {e.currency}
                    {COUNTRIES[e.currency] && " · " + t(COUNTRIES[e.currency][1], COUNTRIES[e.currency][2])}
                  </small>
                </span>
                <span className={"nbadge " + e.impact}>{level[e.impact]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {next && !next.length && <p className="nothing">{t("គ្មានព្រឹត្តិការណ៍ក្នុង 14 ថ្ងៃខាងមុខ", "No events in the next 14 days")}</p>}
      <p className="tzline">{t("ម៉ោងទាំងអស់៖ ", "All times: ") + zoneName(t, tz, Date.now())}</p>
      <button type="button" className="viewcal" onClick={() => open()}>
        <CalendarDays size={18} />
        {t("មើលប្រតិទិន", "View calendar")}
        <ArrowRight size={17} />
      </button>
    </section>
  );
}
