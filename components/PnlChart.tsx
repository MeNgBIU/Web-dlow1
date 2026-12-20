"use client";
import { useState } from "react";
import { signed } from "@/lib/data";
import { niceScale } from "@/lib/pnlView";
import { khDayStart } from "@/lib/time";
import { tone } from "./Analytics";
import { dayName, MONTHS_KM, Segments } from "./Parts";
import type { T } from "./ui";

export type Bar = { key: string; value: number }; // key: "2026-12-18", or "2026-12" for a month
const short = (v: number) => (Math.abs(v) >= 1e6 ? v / 1e6 + "M" : Math.abs(v) >= 1e4 ? v / 1e3 + "K" : v.toLocaleString("en-US"));
const daysIn = (month: string) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();

/**
 * Net P&L per day (or month) as bars from a zero line, or added up as one line. It draws only figures it is given:
 * `month` keeps an empty place for the days without trades, so a gap reads as "no trades".
 */
export default function PnlChart({ t, bars, unit, month }: { t: T; bars: Bar[]; unit: string; month?: string }) {
  const [mode, setMode] = useState<"bars" | "line">("bars");
  const [at, setAt] = useState<number | null>(null);
  const values = new Map(bars.map((b) => [b.key, b.value]));
  const keys = month ? Array.from({ length: daysIn(month) }, (_, i) => month + "-" + String(i + 1).padStart(2, "0")) : bars.map((b) => b.key).sort();
  let sum = 0;
  const points = keys.map((key) => {
    const value = values.get(key);
    sum += Math.round((value || 0) * 1e6);
    return { key, value, total: sum / 1e6 };
  });
  // The line ends at the last day with trades. Later days have not happened or have no figures.
  const last = points.findLastIndex((p) => p.value != null);
  const drawn = mode === "line" ? points.slice(0, last + 1).map((p) => p.total) : points.map((p) => p.value || 0);
  const { min, max, ticks } = niceScale(Math.min(0, ...drawn), Math.max(0, ...drawn));
  const y = (v: number) => ((max - v) / (max - min)) * 100;
  const x = (i: number) => ((i + 0.5) / points.length) * 100;
  const name = (key: string) => (key.length === 7 ? t(MONTHS_KM[Number(key.slice(5)) - 1], new Date(key + "-01T00:00:00Z").toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" })) : dayName(t, khDayStart(key), "day"));
  const step = Math.max(1, Math.ceil(points.length / 7));
  const now = at == null ? null : points[at];
  const label = mode === "bars" ? (keys[0]?.length === 7 ? t("ចំណេញខាតប្រចាំខែ", "Net P&L by month") : t("ចំណេញខាតប្រចាំថ្ងៃ", "Net P&L by day")) : t("ចំណេញខាតបូកបន្ត", "Running net P&L");
  if (!bars.length) return <p className="nothing">{t("មិនទាន់មានការជួញដូរក្នុងរយៈពេលនេះ", "No closed trades in this period")}</p>;
  return (
    <figure className="pnlchart">
      <figcaption>
        <h2>{label}</h2>
        <small>{unit}</small>
        <div className="grow" />
        <Segments
          label={t("ប្រភេទក្រាហ្វ", "Chart type")}
          value={mode}
          change={setMode}
          choices={[
            ["bars", keys[0]?.length === 7 ? t("ប្រចាំខែ", "Monthly") : t("ប្រចាំថ្ងៃ", "Daily")],
            ["line", t("បូកបន្ត", "Running total")],
          ]}
        />
      </figcaption>
      <div className="pnlplot" role="img" aria-label={`${label}, ${unit}: ${bars.map((b) => b.key + " " + signed(b.value)).join(", ")}`}>
        {ticks.map((v) => (
          <div key={v} className={"tick" + (v === 0 ? " zero" : "")} style={{ top: y(v) + "%" }}>
            <span>{short(v)}</span>
          </div>
        ))}
        <div
          className="marks"
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setAt(Math.max(0, Math.min(points.length - 1, Math.floor(((e.clientX - r.left) / r.width) * points.length))));
          }}
          onPointerLeave={() => setAt(null)}
        >
          {mode === "bars" ? (
            points.map((p, i) =>
              p.value ? (
                <i
                  key={p.key}
                  className={(p.value > 0 ? "up" : "down") + (at === i ? " on" : "")}
                  style={{ left: x(i) + "%", top: y(Math.max(0, p.value)) + "%", height: `max(2px, ${(Math.abs(p.value) / (max - min)) * 100}%)`, width: `min(24px, ${70 / points.length}%)` }}
                />
              ) : null,
            )
          ) : (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polyline points={drawn.map((v, i) => x(i) + "," + y(v)).join(" ")} />
            </svg>
          )}
          {now && (mode === "bars" ? now.value != null : at! <= last) && (
            <>
              {mode === "line" && <u className="dot" style={{ left: x(at!) + "%", top: y(now.total) + "%" }} />}
              <div className="tip" style={{ left: Math.max(12, Math.min(88, x(at!))) + "%" }}>
                <small>{name(now.key)}</small>
                <b className={tone(mode === "bars" ? now.value! : now.total)}>
                  {signed(mode === "bars" ? now.value! : now.total)} {unit}
                </b>
              </div>
            </>
          )}
        </div>
      </div>
      <div className="xaxis" aria-hidden="true">
        {points.map((p, i) =>
          i % step === 0 ? (
            <span key={p.key} style={{ left: x(i) + "%" }}>
              {month ? i + 1 : name(p.key)}
            </span>
          ) : null,
        )}
      </div>
    </figure>
  );
}
