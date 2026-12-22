"use client";
import { ExternalLink } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { eventDay, stateOf, zoneName } from "@/lib/econView";
import { COUNTRIES, type EconEvent } from "@/lib/newsView";
import { zoneParts } from "@/lib/time";
import { Actual, dash, Flag, Impact, stateName, type Latest } from "./EconParts";
import { dateName } from "./Parts";
import { Modal, type T } from "./ui";

/** Everything the source says about one release, and in plain words what it does not say. */
export default function EconDetails({ t, e, tz, now, latest, close }: { t: T; e: EconEvent; tz: string; now: number; latest: Latest[]; close: () => void }) {
  const country = COUNTRIES[e.currency];
  const state = stateOf(e, now);
  const figures = latest.find((l) => l.metric === e.metric);
  const missing = [
    !e.actual &&
      (state === "upcoming" || state === "tentative"
        ? t("Actual៖ មិនទាន់ចេញផ្សាយ។", "Actual: not released yet.")
        : e.metric
          ? t("Actual៖ ប្រភពមិនទាន់ផ្ដល់តួលេខ ឬយើងមិនទាន់ទទួលបាន។", "Actual: the figure has not reached us yet. The source may be late.")
          : t(`Actual៖ ${e.sourceName} ផ្ដល់ឱ្យយើងតែកាលវិភាគ មិនមានតួលេខ។ សូមអានលទ្ធផលនៅគេហទំព័រប្រភព។`, `Actual: ${e.sourceName} gives us the schedule only, not the figures. Read the result at the source.`)),
    !e.forecast && t("Forecast៖ គ្មានប្រភពមានអាជ្ញាប័ណ្ណ។", "Forecast: no licensed source is connected."),
    !e.previous && t("Previous៖ ប្រភពនេះមិនផ្ដល់តួលេខមុនទេ។", "Previous: this source does not give the earlier figure."),
    t("ការពន្យល់៖ ប្រភពមិនផ្ដល់ការពន្យល់ក្នុងកាលវិភាគទេ។", "Description: the source's schedule has none."),
    !figures?.history.length && t("តួលេខចាស់ៗ៖ មិនមានសម្រាប់ព្រឹត្តិការណ៍នេះ។", "Earlier releases: not available for this event."),
  ].filter(Boolean);
  const seen = e.seen ? zoneParts(e.seen, tz) : null;
  return (
    <Modal wide title={t("ព័ត៌មានលម្អិត", "Event details")} close={close}>
      <div className="econmore">
        <header>
          <Flag currency={e.currency} size={44} />
          <div>
            <h3>{e.title}</h3>
            <p>
              {country ? t(country[1], country[2]) + " · " : ""}
              {e.currency}
            </p>
          </div>
        </header>
        <div className="econtags">
          <Impact t={t} e={e} full />
          <em className={"econstate " + state}>{stateName(t)[state]}</em>
        </div>
        <dl className="econvalues">
          <div>
            <dt>Actual</dt>
            <dd>
              <Actual t={t} e={e} />
            </dd>
          </div>
          <div>
            <dt>Forecast</dt>
            <dd>{dash(e.forecast)}</dd>
          </div>
          <div>
            <dt>Previous</dt>
            <dd>
              {dash(e.previous)}
              {e.revisedFrom && (
                <small>
                  {t("កែប្រែពី", "revised from")} {e.revisedFrom}
                </small>
              )}
            </dd>
          </div>
        </dl>
        <dl className="facts">
          <div>
            <dt>{t("ពេលចេញផ្សាយ", "Release time")}</dt>
            <dd>
              {dateName(t, eventDay(e, tz), "long")}
              <br />
              {e.tentative ? t("មិនទាន់កំណត់ម៉ោង", "Time not set") : zoneParts(e.starts, tz).time + " · " + zoneName(t, tz, e.starts)}
            </dd>
          </div>
          <div>
            <dt>{t("ម៉ោងនៅប្រភព", "Time at the source")}</dt>
            <dd>
              {e.sourceLocal}
              {!e.sourceLocal.endsWith("UTC") && " (New York)"}
            </dd>
          </div>
          {e.refPeriod && (
            <div>
              <dt>{t("សម្រាប់រយៈពេល", "Reference period")}</dt>
              <dd>{e.refPeriod}</dd>
            </div>
          )}
          <div>
            <dt>{t("ប្រភពផ្លូវការ", "Official source")}</dt>
            <dd>{e.sourceName}</dd>
          </div>
          {seen && (
            <div>
              <dt>{t("អានពីប្រភពចុងក្រោយ", "Last read from the source")}</dt>
              <dd>
                {dateName(t, seen.date, "day")}, {seen.time}
              </dd>
            </div>
          )}
        </dl>
        {!!figures?.history.length && (
          <section>
            <h4>{t("តួលេខប្រចាំខែមុនៗ", "Earlier months")}</h4>
            <ul className="econpast">
              {figures.history.map((h) => (
                <li key={h.period}>
                  <span>{h.period}</span>
                  <b>{h.value}</b>
                </li>
              ))}
            </ul>
            <small>{t("តួលេខបច្ចុប្បន្នរបស់ BLS រួមទាំងការកែប្រែ។", "As BLS states them now, revisions included.")}</small>
          </section>
        )}
        <section className="econmissing">
          <h4>{t("អ្វីដែលមិនមាន", "What is not available")}</h4>
          <ul>
            {missing.map((m) => (
              <li key={String(m)}>{m}</li>
            ))}
          </ul>
        </section>
        <small>{t(`កម្រិតសំខាន់ជាចំណាត់ថ្នាក់របស់ ${BRAND}។ មិនមែនជាសញ្ញាជួញដូរទេ។`, `Impact is a ${BRAND} classification. This is not a trading signal.`)}</small>
        <a className="primary" href={e.url} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={17} />
          {t("មើលនៅ", "Open at")} {e.sourceName}
        </a>
      </div>
    </Modal>
  );
}
