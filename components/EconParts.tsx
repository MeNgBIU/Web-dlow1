// Small pieces of the Economic Calendar: shared by the table, the next event, the side list and the details.
import { against, type EventState } from "@/lib/econView";
import { COUNTRIES, type EconEvent } from "@/lib/newsView";
import type { T } from "./ui";
import { impactName } from "./Upcoming";

export type Latest = { metric: string; title: string; period: string; value: string | null; previous: string | null; revisedFrom: string | null; history: { period: string; value: string }[]; series: string; url: string };

export const dash = (v: string | null) => v ?? "—";
export const stateName = (t: T): Record<EventState, string> => ({
  upcoming: t("ខាងមុខ", "Upcoming"),
  tentative: t("មិនទាន់កំណត់ម៉ោង", "Time not set"),
  released: t("បានចេញផ្សាយ", "Released"),
  waiting: t("រង់ចាំតួលេខ", "Awaiting figure"),
  past: t("ហួសម៉ោងហើយ", "Time passed"),
});
export const Flag = ({ currency, size }: { currency: string; size: number }) =>
  COUNTRIES[currency] ? <img className="econflag" src={`/flags/${COUNTRIES[currency][0]}.svg`} alt="" width={size} height={size} decoding="async" /> : null;

export function Impact({ t, e, full = false }: { t: T; e: EconEvent; full?: boolean }) {
  const name = impactName(t)[e.impact];
  return (
    <span className={"econimpact " + e.impact}>
      <i aria-hidden="true" />
      {full ? t("សំខាន់កម្រិត" + name, name + " impact") : name}
    </span>
  );
}

/** Actual, coloured only by how it compares with the forecast as a number. */
export function Actual({ t, e }: { t: T; e: EconEvent }) {
  const by = against(e.actual, e.forecast);
  if (!by) return <>{dash(e.actual)}</>;
  return (
    <span className={by > 0 ? "pos" : "neg"} title={by > 0 ? t("ខ្ពស់ជាង Forecast", "Above the forecast") : t("ទាបជាង Forecast", "Below the forecast")}>
      {e.actual}
    </span>
  );
}
