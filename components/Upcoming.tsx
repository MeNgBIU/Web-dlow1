"use client";
import { ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { COUNTRIES, type EconEvent } from "@/lib/newsView";
import { khParts } from "@/lib/time";
import { Countdown, dayName, Waiting } from "./Parts";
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

/** The next four releases, beside the news. */
export default function Upcoming({ t, open }: { t: T; open: (e?: EconEvent) => void }) {
  const { next, failed, again } = useUpcoming(4);
  const first = next?.find((e) => !e.tentative);
  const level = impactName(t);
  return (
    <section className="block" aria-labelledby="upcoming">
      <div className="blockhead">
        <h2 id="upcoming">{t("ព្រឹត្តិការណ៍ខាងមុខ", "Upcoming events")}</h2>
        <div className="grow" />
        <button className="seeall" onClick={() => open()}>
          {t("ទាំងអស់", "See all")}
        </button>
      </div>
      {!next && !failed && <Waiting t={t} rows={3} />}
      {!next && failed && (
        <p className="notice" role="status">
          {t("មិនអាចផ្ទុកប្រតិទិនបាន", "The calendar could not be loaded")}
        </p>
      )}
      {first && (
        <p className="nextline">
          {t("ចេញផ្សាយបន្ទាប់ក្នុង", "Next release in")} <Countdown t={t} to={first.starts} done={again} />
        </p>
      )}
      {next?.map((e) => (
        <button key={e.id} type="button" className="newscard" onClick={() => open(e)}>
          {COUNTRIES[e.currency] && <img src={`/flags/${COUNTRIES[e.currency][0]}.svg`} alt="" width={28} height={28} decoding="async" />}
          <span>
            <b>{e.title}</b>
            <small className={"impact " + e.impact}>
              <i />
              {level[e.impact]} · {dayName(t, e.starts)} {e.tentative ? t("មិនទាន់កំណត់ម៉ោង", "time not set") : khParts(e.starts).time}
            </small>
          </span>
          <ChevronRight size={18} />
        </button>
      ))}
      {next && !next.length && <p className="nothing">{t("គ្មានព្រឹត្តិការណ៍ក្នុង 14 ថ្ងៃខាងមុខ", "No events in the next 14 days")}</p>}
    </section>
  );
}
