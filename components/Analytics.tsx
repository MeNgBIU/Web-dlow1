"use client";
import { RefreshCw } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { signed } from "@/lib/data";
import { STATUS_TEXT, type AccountView, type Pnl } from "@/lib/status";
import { khDayStart } from "@/lib/time";
import { dayName } from "./Parts";
import PnlChart, { type Bar } from "./PnlChart";
import type { T } from "./ui";

export const tone = (v: number) => (v > 0 ? "pos" : v < 0 ? "neg" : "");
export const clock = (ms: number) => new Date(ms).toLocaleString("en-GB", { timeZone: "Asia/Phnom_Penh", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

/** Short name and colour of an account's status. */
export function StatusPill({ t, account }: { t: T; account: AccountView }) {
  const s = STATUS_TEXT[account.status];
  return <em className={"statuspill " + s.tone}>{t(s.km, s.en)}</em>;
}

/** Refresh with its own countdown, so waiting for it does not redraw the calendar every second. */
export function RefreshButton({ t, busy, until, refresh }: { t: T; busy: boolean; until: number; refresh: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const wait = Math.max(0, Math.ceil((until - now) / 1e3));
  useEffect(() => {
    setNow(Date.now());
    if (until <= Date.now()) return;
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= until) clearInterval(timer);
    }, 1e3);
    return () => clearInterval(timer);
  }, [until]);
  return (
    <button className="outline refresh" onClick={refresh} disabled={busy || wait > 0}>
      <RefreshCw size={17} className={busy ? "spin" : ""} />
      {t("ធ្វើបច្ចុប្បន្នភាព", "Refresh")}
      {wait > 0 && ` (${wait})`}
    </button>
  );
}

type Row = [label: string, value: ReactNode, cls?: string];
function Group({ title, side, rows }: { title: string; side?: string; rows: Row[] }) {
  return (
    <section className="block padded figuregroup">
      <h2>
        {title} {side && <small>{side}</small>}
      </h2>
      <dl>
        {rows.map(([label, value, cls]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className={cls || ""}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/**
 * A chart of the period and its figures in groups. `pnl` holds the server's totals; without it (journal, other connections)
 * only what the days themselves say is shown. Open positions stand apart: they are not realized.
 */
export function Analytics({ t, unit, bars, pnl, account, weeks, span }: { t: T; unit: string; bars: Bar[]; pnl: Pnl | null; account: AccountView | null; weeks: boolean; span: string }) {
  const money = (v: string | number) => signed(Number(v));
  const amount = (label: string, v: string | number): Row => [label, money(v), tone(Number(v))];
  const x = pnl?.totals;
  const days = pnl ? pnl.days.map((d) => ({ key: d.date, value: Number(d.net) })) : bars;
  const sorted = [...days].sort((a, b) => b.value - a.value);
  const best = x ? x.best && { key: x.best.date, value: Number(x.best.net) } : sorted[0];
  const worst = x ? x.worst && { key: x.worst.date, value: Number(x.worst.net) } : sorted.at(-1);
  const day = (label: string, d: Bar | null | undefined): Row => [
    label,
    d ? (
      <>
        {money(d.value)}
        <small>{dayName(t, khDayStart(d.key), "day")}</small>
      </>
    ) : (
      "—"
    ),
    tone(d?.value || 0),
  ];
  const s = account?.snapshot;
  const plain = (v: string) => Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (
    <>
      <section className="block padded">
        <PnlChart key={span} t={t} bars={bars} unit={unit} month={/^\d{4}-\d{2}$/.test(span) ? span : undefined} />
      </section>
      <div className="figuregrid">
        {x && (
          <section className="block padded figuregroup">
            <h2>{t("ការជួញដូរបានបិទ", "Closed trades")}</h2>
            {x.trades > 0 && (
              <div className="split" aria-hidden="true">
                <i className="up" style={{ flexGrow: x.wins }} />
                <i className="down" style={{ flexGrow: x.losses }} />
              </div>
            )}
            <dl>
              <div>
                <dt>{t("ចំនួនសរុប", "Total")}</dt>
                <dd>{x.trades}</dd>
              </div>
              <div>
                <dt>{t("ឈ្នះ / ចាញ់", "Won / lost")}</dt>
                <dd>
                  {x.wins} / {x.losses}
                </dd>
              </div>
              <div>
                <dt>{t("អត្រាឈ្នះ", "Win rate")}</dt>
                <dd>{x.winRate == null ? "—" : x.winRate + "%"}</dd>
              </div>
              <div>
                <dt>Profit factor</dt>
                <dd>{x.profitFactor ?? "—"}</dd>
              </div>
            </dl>
          </section>
        )}
        <Group
          title={t("ថ្ងៃជួញដូរ", "Trading days")}
          side={unit}
          rows={[
            [t("ថ្ងៃចំណេញ", "Winning days"), days.filter((d) => d.value > 0).length],
            [t("ថ្ងៃខាត", "Losing days"), days.filter((d) => d.value < 0).length],
            day(t("ថ្ងៃល្អបំផុត", "Best day"), best),
            day(t("ថ្ងៃអាក្រក់បំផុត", "Worst day"), worst),
          ]}
        />
        {x && (
          <Group
            title={t("លទ្ធផល និងថ្លៃ", "Result and costs")}
            side={unit}
            rows={[
              amount(t("ចំណេញ (មុនថ្លៃ)", "Gross profit"), x.gain),
              amount(t("ខាត (មុនថ្លៃ)", "Gross loss"), x.loss),
              amount("Commission", x.commission),
              amount("Swap", x.swap),
              amount(t("ថ្លៃសេវា", "Fees"), x.fee),
              amount(t("ចំណេញខាតសុទ្ធ", "Net P&L"), x.net),
            ]}
          />
        )}
        {pnl && weeks && <Weeks t={t} pnl={pnl} />}
        {s && (
          <section className="block padded figuregroup">
            <h2>
              {t("គណនីឥឡូវនេះ", "Account now")} <small>{unit}</small>
            </h2>
            <dl>
              <div>
                <dt>{t("សមតុល្យ", "Balance")}</dt>
                <dd>{plain(s.balance)}</dd>
              </div>
              <div>
                <dt>Equity</dt>
                <dd>{plain(s.equity)}</dd>
              </div>
              <div>
                <dt>{t("Floating P&L (មិនទាន់បិទ)", "Floating P&L (open)")}</dt>
                <dd className={tone(Number(s.floating))}>{money(s.floating)}</dd>
              </div>
            </dl>
            <small className="at">
              {t("គិតនៅម៉ោង", "As of")} {clock(s.at)} · UTC+7. {t("Floating P&L មិនរាប់បញ្ចូលក្នុងចំណេញខាតសុទ្ធទេ។", "Floating P&L is not part of net P&L.")}
            </small>
          </section>
        )}
      </div>
    </>
  );
}

/** Net P&L for each week (Monday to Sunday) inside the period. */
function Weeks({ t, pnl }: { t: T; pnl: Pnl }) {
  const weeks = new Map<string, number>();
  for (const d of pnl.days) {
    const ms = Date.parse(d.date + "T00:00:00Z");
    const monday = new Date(ms - ((new Date(ms).getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
    weeks.set(monday, (weeks.get(monday) || 0) + Math.round(Number(d.net) * 1e6));
  }
  if (!weeks.size) return null;
  return (
    <Group
      title={t("ប្រចាំសប្ដាហ៍", "By week")}
      side={t("ចន្ទ – អាទិត្យ", "Monday – Sunday")}
      rows={[...weeks].map(([monday, v]): Row => {
        const sunday = new Date(Date.parse(monday + "T00:00:00Z") + 6 * 864e5).toISOString().slice(0, 10);
        const name = (d: string) => dayName(t, khDayStart(d), "day");
        return [name(monday < pnl.from ? pnl.from : monday) + " – " + name([sunday, pnl.to].sort()[0]), signed(v / 1e6), tone(v)];
      })}
    />
  );
}
