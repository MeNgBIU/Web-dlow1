"use client";
// The parts of the P&L page: the banner, the connection's status, the month, the legend and one day. They show what they are given.
import { ArrowRight, CalendarDays, CircleAlert, CircleCheck, Link2, LogIn, Plug, Plus, PlugZap, WifiOff, X } from "lucide-react";
import { signed } from "@/lib/data";
import { dayCosts, monthCells, shortMoney } from "@/lib/pnlView";
import { syncLook, type AccountView } from "@/lib/status";
import { khDayStart } from "@/lib/time";
import { clock, tone } from "./Analytics";
import type { Entry } from "./Calendar";
import { DealRow, type Deal } from "./History";
import { useTurn } from "./motion";
import { dayName } from "./Parts";
import { Spinner, type T } from "./ui";

/** "Sunday, 20 December 2026" */
export const fullDay = (t: T, date: string) => {
  const name = dayName(t, khDayStart(date), "long");
  return t(name, name.replace(" ", ", "));
};

/** For a guest, and for a member without an MT5 account. Signing in and connecting are two things, so they are two buttons. */
export function ConnectBanner({ t, guest, connect, signIn, close }: { t: T; guest: boolean; connect: () => void; signIn: () => void; close: () => void }) {
  return (
    <section className="pnlbanner" aria-label={t("ភ្ជាប់ MT5", "Connect MT5")}>
      <i aria-hidden="true">
        <Link2 />
      </i>
      <div>
        <h2>{t("ភ្ជាប់គណនី MT5 ដើម្បីទាញប្រវត្តិជួញដូរ។", "Connect your MT5 account to sync trade history.")}</h2>
        <p>
          {guest
            ? t("ទាញការជួញដូរ P&L និងស្ថិតិពី MT5 ដោយស្វ័យប្រវត្តិ។", "Automatically import your trades, P&L and analytics from MT5.")
            : t("អ្នកបានចូលគណនីគេហទំព័រហើយ ប៉ុន្តែមិនទាន់ភ្ជាប់គណនី MT5 ទេ។", "You are signed in to the website, but no MT5 account is connected yet.")}
        </p>
      </div>
      <div className="banneracts">
        <button className={guest ? "outline" : "primary"} onClick={connect}>
          <PlugZap size={17} />
          {t("ភ្ជាប់ MT5", "Connect MT5")}
        </button>
        {guest && (
          <button className="primary" onClick={signIn}>
            <LogIn size={17} />
            {t("ចូលគណនី", "Sign in")}
          </button>
        )}
      </div>
      <button className="ic" aria-label={t("បិទ", "Close")} title={t("បិទ", "Close")} onClick={close}>
        <X size={19} />
      </button>
    </section>
  );
}

const ICONS = { ok: CircleCheck, linked: Plug, warn: CircleAlert, off: WifiOff };
/** The connection in one line, and when it was last read. The check mark needs the server's own "synced". */
export function SyncStatus({ t, account, offline, asked }: { t: T; account: AccountView | null; offline: boolean; asked: boolean }) {
  const s = syncLook(account?.status ?? null, { offline, asked });
  const Icon = s.kind === "busy" ? null : ICONS[s.kind];
  return (
    <>
      <span>
        <em className={"syncstate " + s.tone} data-kind={s.kind}>
          {Icon ? <Icon size={19} aria-hidden="true" /> : <Spinner />}
          {t(s.km, s.en)}
        </em>
        {account?.simulated && <b className="neg">SIMULATED</b>}
      </span>
      <small>
        {t("សមកាលកម្មចុងក្រោយ", "Last sync")} {account?.lastSync ? clock(account.lastSync) : "—"}
        {account?.nextSync && (
          <em>
            {" · "}
            {t("បន្ទាប់", "next")} {clock(account.nextSync)}
          </em>
        )}
        {" · UTC+7"}
      </small>
    </>
  );
}

/** The same status, small enough for a row of the account list. */
export function SyncDot({ t, account }: { t: T; account: AccountView }) {
  const s = syncLook(account.status);
  return <span className={"syncdot " + s.tone}>{t(s.km, s.en)}</span>;
}

export type DayFigure = { net: number; trades: number | null };

/** One month, Monday to Sunday. A day without trades shows no figure; a day whose trades add up to nothing shows 0.00. */
export function MonthGrid({
  t,
  month,
  today,
  picked,
  days,
  unit,
  journal,
  narrow,
  wide,
  bar,
  pick,
}: {
  t: T;
  month: string;
  today: string;
  picked: string;
  days: Map<string, DayFigure>;
  unit: string;
  journal: boolean;
  narrow: boolean;
  wide: boolean;
  bar: (v: number) => React.ReactNode;
  pick: (date: string) => void;
}) {
  const grid = useTurn<HTMLDivElement>(month);
  return (
    <div className="monthgrid" onKeyDown={arrows} ref={grid}>
      {t("ចន្ទ អង្គារ ពុធ ព្រហ. សុក្រ សៅរ៍ អាទិត្យ", "Mon Tue Wed Thu Fri Sat Sun")
        .split(" ")
        .map((d) => (
          <div key={d} className="dow">
            {d}
          </div>
        ))}
      {monthCells(month).map(({ date, day, inside }) => {
        if (!inside)
          return (
            <div key={date} className="blank" aria-hidden="true">
              {day}
            </div>
          );
        const f = days.get(date);
        const count = f?.trades ? tradeCount(t, f.trades, journal) : "";
        return (
          <button
            key={date}
            aria-label={dayName(t, khDayStart(date), "long") + (f ? ", " + signed(f.net) + " " + unit + (count && ", " + count) : "")}
            aria-pressed={wide ? date === picked : undefined}
            aria-haspopup={wide ? undefined : "dialog"}
            aria-current={date === today ? "date" : undefined}
            className={["day", date === today && "current", date === picked && "picked", f && (f.net > 0 ? "win" : f.net < 0 ? "loss" : "even")].filter(Boolean).join(" ")}
            onClick={() => pick(date)}
          >
            <span>{day}</span>
            {f && <Amount v={f.net} narrow={narrow} />}
            {count && !narrow && <small>{count}</small>}
            {!!f?.net && bar(f.net)}
          </button>
        );
      })}
    </div>
  );
}

/** An amount as large as its square allows. One that is too long for a small square is shortened there; the day itself has the exact one. */
function Amount({ v, narrow }: { v: number; narrow: boolean }) {
  const text = narrow ? shortMoney(v) : signed(v);
  const long = !narrow && text.length > 10;
  return (
    <b className={(long ? "long " : "") + tone(v)} style={{ "--n": text.length } as React.CSSProperties}>
      {long ? (
        <>
          <i>{text}</i>
          <i aria-hidden="true">{shortMoney(v)}</i>
        </>
      ) : (
        text
      )}
    </b>
  );
}

const tradeCount = (t: T, n: number, journal: boolean) => (journal ? t(`${n} កំណត់ត្រា`, n === 1 ? "1 entry" : n + " entries") : t(`${n} ការជួញដូរ`, n === 1 ? "1 trade" : n + " trades"));

/** Arrow keys move between the days of the month. */
function arrows(e: React.KeyboardEvent<HTMLDivElement>) {
  const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
  const days = [...e.currentTarget.querySelectorAll<HTMLElement>(".day")];
  const at = days.indexOf(document.activeElement as HTMLElement);
  if (!by || at < 0) return;
  e.preventDefault();
  days[at + by]?.focus();
}

/** What the colours mean, each with a sign as well, for people who do not see the colours apart. */
export function Legend({ t, today }: { t: T; today: boolean }) {
  return (
    <ul className="pnllegend" aria-label={t("អត្ថន័យពណ៌", "What the colours mean")}>
      <li>
        <i className="win">+</i>
        {t("ចំណេញ", "Profit")}
      </li>
      <li>
        <i className="loss">−</i>
        {t("ខាត", "Loss")}
      </li>
      <li>
        <i />
        {t("គ្មានការជួញដូរ", "No trades")}
      </li>
      {today && (
        <li className="now">
          <i className="now" />
          {t("ថ្ងៃនេះ", "Today")}
        </li>
      )}
    </ul>
  );
}

/** No day is chosen yet. */
export function NoDay({ t, waiting, empty, add }: { t: T; waiting: boolean; empty: boolean; add?: () => void }) {
  return (
    <div className="noday">
      <i aria-hidden="true">
        <CalendarDays />
      </i>
      <h3>{t("ជ្រើសថ្ងៃណាមួយ ដើម្បីមើលលម្អិត។", "Select a day to view details.")}</h3>
      {waiting ? <p>{t("មិនទាន់ទទួលទិន្នន័យ", "Waiting for data")}</p> : empty && <p>{t("មិនទាន់មានកំណត់ត្រា។", "No entries yet.")}</p>}
      {add && (
        <button className="btn-flat" onClick={add}>
          <Plus size={18} />
          {t("បន្ថែម P&L", "Add P&L")}
        </button>
      )}
    </div>
  );
}

const PREVIEW = 5;
/** One day: net P&L, closed trades, costs, and the first few deals or entries. The whole list is on the Trade history tab. */
export function DayDetails({
  t,
  date,
  unit,
  rows,
  net,
  waiting,
  mt5,
  trades,
  edit,
  remove,
  add,
}: {
  t: T;
  date: string;
  unit: string;
  rows: (Entry | Deal)[];
  net: number;
  waiting: boolean;
  mt5: boolean;
  trades: number | null; // null: not supplied by this connection
  edit: (e: Entry) => void;
  remove: (e: Entry) => void;
  add: () => void;
}) {
  const costs = mt5 && !waiting ? dayCosts(rows) : null;
  const cost = (v: number | undefined) => (v == null ? "—" : signed(v));
  return (
    <>
      <div className="daynet">
        <small>{t("ចំណេញខាតសុទ្ធ", "Net P&L")}</small>
        <strong className={waiting ? "" : tone(net)}>
          {waiting ? "—" : signed(net)} <small>{unit}</small>
        </strong>
      </div>
      {mt5 && (
        <dl className="facts">
          <div>
            <dt>{t("ការជួញដូរបានបិទ", "Closed trades")}</dt>
            <dd>{trades ?? "—"}</dd>
          </div>
          <div>
            <dt>Commission</dt>
            <dd>{cost(costs?.commission)}</dd>
          </div>
          <div>
            <dt>Swap</dt>
            <dd>{cost(costs?.swap)}</dd>
          </div>
          <div>
            <dt>{t("ថ្លៃសេវាជួញដូរ", "Trading fees")}</dt>
            <dd>{cost(costs?.fee)}</dd>
          </div>
        </dl>
      )}
      <div>
        <h3 className="historytitle">
          {mt5 ? t("ប្រវត្តិជួញដូរ", "Trade history") : t("កំណត់ត្រា", "Entries")} {!!rows.length && <small>{rows.length}</small>}
        </h3>
        {!rows.length && <p className="nothing">{waiting ? t("មិនទាន់ទទួលទិន្នន័យ", "Waiting for data") : mt5 ? t("គ្មានការជួញដូរនៅថ្ងៃនេះទេ។", "No trades on this day.") : t("មិនមានកំណត់ត្រាសម្រាប់ថ្ងៃនេះទេ។", "No entries for this day.")}</p>}
        {!!rows.length && (
          <div className="history">
            {rows.slice(0, PREVIEW).map((e, i) => (
              <DealRow key={e.id ?? i} t={t} e={e} mt5={mt5} edit={edit} remove={remove} />
            ))}
          </div>
        )}
        {!!rows.length && (
          <a className="dayhistory" href={"#history/" + date}>
            {t("មើលប្រវត្តិជួញដូរ", "View trade history")}
            <ArrowRight size={17} />
          </a>
        )}
      </div>
      {!mt5 && (
        <button className="primary" onClick={add}>
          <Plus size={18} />
          {t("បន្ថែម P&L", "Add P&L")}
        </button>
      )}
    </>
  );
}
