"use client";
import { selfProblem } from "./SelfConnect";
import { CalendarDays, ChevronLeft, ChevronRight, Info, NotebookPen, Pencil, Plus, PlugZap, RefreshCw, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { dailyTotals, khDate, mt5Get, signed, type Session } from "@/lib/data";
import { Modal, type T } from "./ui";

export type Entry = {
  id: string;
  kind: string;
  title: string;
  body: string;
  url: string;
  date?: string;
  amount?: number;
  currency?: string;
  done?: boolean;
  created?: number;
};
type Ledger = { funding: number; adjustments: { type: string; count: number }[]; missingCosts: number; zoneVerified: boolean };
type Deal = { id?: string; date: string; amount: number; title: string; body: string };

const pad = (n: number) => String(n).padStart(2, "0");
const monthOf = (d: string) => d.slice(0, 7);

/** P&L calendar: manual USD / USC ledgers, or read-only MT5 deals grouped by Cambodia day. */
export default function Calendar({
  t,
  session,
  items,
  add,
  edit,
  remove,
  connect,
}: {
  t: T;
  session: Session | null;
  items: Entry[];
  add: (date: string, currency: string) => void;
  edit: (e: Entry) => void;
  remove: (e: Entry) => void;
  connect: () => void;
}) {
  const today = khDate();
  const [month, setMonth] = useState(monthOf(today));
  const [day, setDay] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [deals, setDeals] = useState<Deal[]>([]);
  const [sync, setSync] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [synced, setSynced] = useState(0);
  const [reason, setReason] = useState(""); // why the last sync did not complete
  const [live, setLive] = useState(true); // self-hosted: is an MT5 session open right now?
  const [ledger, setLedger] = useState<Ledger | null>(null);
  const [mode, setMode] = useState(session ? "mt5" : "manual");
  const mt5 = !!session && mode === "mt5";
  const self = session?.provider === "self-hosted";
  const unit = mt5 ? session!.currency : currency;
  const [year, mon] = month.split("-").map(Number);
  const days = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(year, mon - 1, 1)).getUTCDay() + 6) % 7; // Monday first
  const shift = (n: number) => setMonth(new Date(Date.UTC(year, mon + n - 1, 1)).toISOString().slice(0, 7));
  const title =
    t("មករា កុម្ភៈ មីនា មេសា ឧសភា មិថុនា កក្កដា សីហា កញ្ញា តុលា វិច្ឆិកា ធ្នូ", "January February March April May June July August September October November December").split(
      " ",
    )[mon - 1] +
    " " +
    year;

  useEffect(() => {
    setMode(session ? "mt5" : "manual");
    setDeals([]);
    setDay("");
  }, [session]);

  // MT5 deals for the month, refreshed every 30 s.
  useEffect(() => {
    if (!mt5) {
      setSync("");
      return;
    }
    let dead = false;
    let timer: ReturnType<typeof setTimeout>;
    setDeals([]);
    setSync("loading");
    setSynced(0);
    setReason("");
    setLedger(null);
    let wait = 3e4;
    let force = refresh > 0;
    async function poll() {
      try {
        const cloud = session!.kind === "cloud";
        const r = await mt5Get(session!, "deals?month=" + month + (cloud && force ? "&refresh=1" : ""));
        force = false;
        if (dead) return;
        if (!Array.isArray(r.deals)) throw Error();
        setDeals(r.deals);
        if (cloud) {
          // The server reports whether the month is fully synced; anything else is not shown as zero.
          // After a failure, the last complete copy stays on screen and is marked as old.
          const state = r.sync?.state;
          setSync(r.sync?.complete ? "" : state === "error" || state === "partial" ? state : "loading");
          setSynced(r.sync?.lastOk || 0);
          setReason(r.sync?.error || "");
          setLive(r.live !== false);
          setLedger(r.ledger ?? null);
          wait = state === "syncing" || state === "partial" ? 3e3 : 3e4;
        } else {
          setSync("");
          setSynced(Date.now());
        }
      } catch {
        if (!dead) setSync("error");
      }
      if (!dead) timer = setTimeout(poll, wait);
    }
    poll();
    return () => {
      dead = true;
      clearTimeout(timer);
    };
  }, [mt5, session, month, refresh]);

  const rows: (Entry | Deal)[] = (mt5 ? deals : items.filter((e) => e.currency === unit)).filter((e) => e.date?.startsWith(month + "-"));
  const totals = dailyTotals(rows);
  const values = Object.values(totals);
  const net = values.reduce((s, v) => s + Math.round(v * 1e6), 0) / 1e6;
  const tone = (v: number) => (v > 0 ? "pos" : v < 0 ? "neg" : "");
  const waiting = mt5 && !!sync && !synced; // failed or pending sync is not zero P&L
  const dayRows = rows.filter((e) => e.date === day);

  return (
    <>
      <div className="sectionbar">
        <div className="mode">
          <button className={mt5 ? "" : "chosen"} onClick={() => setMode("manual")}>
            <NotebookPen size={16} />
            {t("កត់ដោយដៃ", "Manual")}
          </button>
          <button onClick={() => (session ? setMode("mt5") : connect())} className={mt5 ? "chosen" : ""}>
            <PlugZap size={16} /> {session ? session.account : "MT5"}
          </button>
        </div>
        <div className="grow" />
        {mt5 ? (
          <button className="outline" onClick={() => setRefresh((n) => n + 1)}>
            <RefreshCw size={17} />
            {t("ធ្វើបច្ចុប្បន្នភាព", "Refresh")}
          </button>
        ) : (
          <>
            <select className="cur" aria-label="Currency" onChange={(e) => setCurrency(e.target.value)} value={currency}>
              <option value="USD">USD</option>
              <option value="USC">USC</option>
            </select>
            <button className="primary" onClick={() => add(month === monthOf(today) ? today : month + "-01", currency)}>
              <Plus size={18} />
              {t("បន្ថែម P&L", "Add P&L")}
            </button>
          </>
        )}
      </div>
      {mt5 && (
        <p className={"muted sync " + (sync === "error" ? "neg" : "")}>
          {session?.simulated && <b className="neg">SIMULATED · </b>}
          {sync === "partial"
            ? selfProblem(t, "history-incomplete")
            : sync === "error"
            ? self
              ? t("មិនមែនចំណេញខាតសូន្យទេ។ ", "This is not zero P&L. ") +
                selfProblem(t, reason) +
                (synced ? " " + t("កំពុងបង្ហាញទិន្នន័យចាស់ ពីម៉ោង", "Showing older data from") + " " + new Date(synced).toLocaleString("en-GB", { timeZone: "Asia/Phnom_Penh" }) : "")
              : session!.kind === "cloud"
              ? t("ការធ្វើសមកាលកម្មបរាជ័យ — មិនមែនចំណេញខាតសូន្យទេ។ សូមចុចធ្វើបច្ចុប្បន្នភាព។", "Sync failed — this is not zero P&L. Press Refresh to retry.")
              : t("មិនអាចទាញទិន្នន័យបាន។ សូមពិនិត្យ Bridge។", "Sync failed. Check the bridge.")
            : sync === "loading"
              ? t("កំពុងទាញទិន្នន័យ…", "Syncing…")
              : t("បានធ្វើបច្ចុប្បន្នភាព", "Last synced") + " " + new Date(synced).toLocaleTimeString("en-GB", { timeZone: "Asia/Phnom_Penh" })}
          {" · UTC+7"}
          {session?.kind === "cloud" && " · " + [session.broker, session.server, session.account].filter(Boolean).join(" · ")}
        </p>
      )}
      {mt5 && self && !live && (
        <button className="primary" onClick={connect}>
          <PlugZap size={17} />
          {t("ភ្ជាប់ម្ដងទៀត", "Reconnect")}
        </button>
      )}
      <div className="stats">
        {(
          [
            [t("ចំណេញខាតប្រចាំខែ", "Monthly net P&L"), signed(net) + " " + unit, tone(net)],
            [mt5 ? t("ប្រតិបត្តិការ", "Deals") : t("កំណត់ត្រា", "Entries"), rows.length, ""],
            [t("ថ្ងៃចំណេញ", "Winning days"), values.filter((v) => v > 0).length, "pos"],
            [t("ថ្ងៃខាត", "Losing days"), values.filter((v) => v < 0).length, "neg"],
          ] as [string, string | number, string][]
        ).map(([label, value, cls]) => (
          <div key={label}>
            <small>{label}</small>
            <b className={String(cls)}>{waiting ? "—" : value}</b>
          </div>
        ))}
      </div>
      <section className="cal">
        <div className="calbar">
          <CalendarDays size={21} className="gold" />
          <h2>{title}</h2>
          <div className="grow" />
          <button className="ic" aria-label="Previous month" onClick={() => shift(-1)}>
            <ChevronLeft />
          </button>
          <button className="today" onClick={() => setMonth(monthOf(today))}>
            {t("ថ្ងៃនេះ", "Today")}
          </button>
          <button className="ic" aria-label="Next month" onClick={() => shift(1)}>
            <ChevronRight />
          </button>
        </div>
        <div className="monthgrid">
          {t("ចន្ទ អង្គារ ពុធ ព្រហ. សុក្រ សៅរ៍ អាទិត្យ", "Mon Tue Wed Thu Fri Sat Sun")
            .split(" ")
            .map((d) => (
              <div key={d} className="dow">
                {d}
              </div>
            ))}
          {Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => {
            const n = i - lead + 1;
            const date = month + "-" + pad(n);
            const v = totals[date];
            return n < 1 || n > days ? (
              <div key={i} className="blank" />
            ) : (
              <button
                key={i}
                aria-label={date + (v == null ? "" : " " + signed(v))}
                className={"day " + (date === today ? "current " : "") + (v > 0 ? "win" : v < 0 ? "loss" : "")}
                onClick={() => setDay(date)}
              >
                <span>{n}</span>
                {v != null && <b className={tone(v)}>{signed(v)}</b>}
              </button>
            );
          })}
        </div>
      </section>
      <div className="footnote">
        <Info size={17} />
        <span>
          {mt5
            ? t(
                "គិតតាមថ្ងៃកត់ត្រា UTC+7។ បូក Profit, Commission, Swap និង Fee លើប្រតិបត្តិការទិញលក់ និងកម្រៃជើងសាដែលកត់ដាច់ដោយឡែក។ មិនរាប់ការដាក់ប្រាក់ ដកប្រាក់ ឬ Floating P&L។",
                "UTC+7 posting date. Includes booked profit, commission, swap and fees on trades plus separate commission deals. Excludes deposits, withdrawals and floating P&L.",
              )
            : t(
                "ចុចលើថ្ងៃណាមួយដើម្បីមើល ឬបញ្ចូលចំណេញខាតសុទ្ធ។ កំណត់ត្រាដោយដៃ និងទិន្នន័យ MT5 ត្រូវបានគណនាដាច់ដោយឡែក។",
                "Choose a day to inspect or add net P&L. Manual entries and MT5 deals are calculated separately.",
              )}{" "}
          {unit === "USC" && "100 USC = 1 USD."}
        </span>
      </div>
      {mt5 && ledger && !waiting && (
        <small className="muted ledgernote" role="note">
          {!rows.length &&
            (ledger.funding || ledger.adjustments.length
              ? t("ខែនេះមានតែចលនាទឹកប្រាក់ គ្មានប្រតិបត្តិការជួញដូរទេ។ ", "This month has ledger movements but no trading deals. ")
              : t("ខែនេះគ្មានប្រតិបត្តិការក្នុងប្រវត្តិ MT5 ទេ។ ", "MT5 history has no deals this month. "))}
          {!!ledger.funding && t(`មិនរាប់ការដាក់/ដកប្រាក់ ឬ Credit ${ledger.funding}។ `, `${ledger.funding} deposit, withdrawal or credit row(s) not counted. `)}
          {!!ledger.adjustments.length && (
            <span className="neg">
              {t("ការកែតម្រូវដែលមិនរាប់បញ្ចូល សូមផ្ទៀងផ្ទាត់ជាមួយ MT5៖ ", "Adjustments left out, please compare with MT5: ")}
              {ledger.adjustments.map((a) => `${a.type} ×${a.count}`).join(", ")}.{" "}
            </span>
          )}
          {!!ledger.missingCosts && (
            <span className="neg">{t(`ប្រតិបត្តិការ ${ledger.missingCosts} ខ្វះព័ត៌មានថ្លៃសេវា។ `, `${ledger.missingCosts} deal(s) came without full cost fields. `)}</span>
          )}
          {!ledger.zoneVerified && t("ម៉ោងរបស់ Server មិនទាន់បានផ្ទៀងផ្ទាត់ជាមួយ Statement MT5 ទេ។ ប្រតិបត្តិការជិតពាក់កណ្ដាលអធ្រាត្រអាចធ្លាក់លើថ្ងៃជាប់គ្នា។", "Server time is not yet checked against an MT5 statement: deals near midnight may fall on the neighbouring day.")}
        </small>
      )}
      {day && (
        <Modal title={day} close={() => setDay("")}>
          <div className="sectionbar">
            <span>{t("ចំណេញខាតសុទ្ធ", "Net P&L")}</span>
            <div className="grow" />
            <strong className={tone(totals[day])}>{waiting ? "—" : signed(totals[day] || 0) + " " + unit}</strong>
          </div>
          {!dayRows.length && (
            <p className="muted">{waiting ? t("មិនទាន់ទទួលទិន្នន័យ", "Waiting for data") : t("មិនមានកំណត់ត្រាសម្រាប់ថ្ងៃនេះទេ។", "No entries for this day.")}</p>
          )}
          {dayRows.map((e, i) => (
            <div key={e.id ?? i} className="deal">
              <div>
                <b>{e.title}</b>
                <small>{e.body}</small>
              </div>
              <b className={tone(e.amount || 0)}>{signed(e.amount || 0)}</b>
              {!mt5 && (
                <>
                  <button
                    className="ic"
                    title="Edit"
                    onClick={() => {
                      setDay("");
                      edit(e as Entry);
                    }}
                  >
                    <Pencil />
                  </button>
                  <button
                    title="Delete"
                    className="ic"
                    onClick={() => {
                      setDay("");
                      remove(e as Entry);
                    }}
                  >
                    <Trash2 />
                  </button>
                </>
              )}
            </div>
          ))}
          {!mt5 && (
            <button
              className="primary"
              onClick={() => {
                add(day, currency);
                setDay("");
              }}
            >
              <Plus size={18} />
              {t("បន្ថែម P&L", "Add P&L")}
            </button>
          )}
        </Modal>
      )}
    </>
  );
}
