"use client";
import { ChevronLeft, ChevronRight, Pencil, Search, Trash2, X } from "lucide-react";
import { useState } from "react";
import { signed } from "@/lib/data";
import { dealParts } from "@/lib/pnlView";
import { khDayStart } from "@/lib/time";
import { tone } from "./Analytics";
import type { Entry } from "./Calendar";
import { dayName, Segments, useMedia } from "./Parts";
import type { T } from "./ui";

export type Deal = { id?: string; date: string; amount: number; title: string; body: string };
type Change = { edit: (e: Entry) => void; remove: (e: Entry) => void };
const PAGE = 50;
const side = (s: string) => s.replaceAll("_", " ");
/** BUY and SELL in their own colours; anything else (a separate commission posting) stays grey. */
export const Side = ({ name, volume = "" }: { name: string; volume?: string }) => <em className={"side " + (name === "BUY" ? "buy" : name === "SELL" ? "sell" : "")}>{[side(name), volume].filter(Boolean).join(" ")}</em>;

function Actions({ t, e, edit, remove }: { t: T; e: Entry } & Change) {
  return (
    <>
      <button className="ic" title={t("កែប្រែ", "Edit")} aria-label={t("កែប្រែ", "Edit") + " " + e.title} onClick={() => edit(e)}>
        <Pencil />
      </button>
      <button className="ic" title={t("លុប", "Delete")} aria-label={t("លុប", "Delete") + " " + e.title} onClick={() => remove(e)}>
        <Trash2 />
      </button>
    </>
  );
}

/** One deal or journal entry as a line: what it was, its costs and the net result. */
export function DealRow({ t, e, mt5, edit, remove }: { t: T; e: Entry | Deal; mt5: boolean } & Change) {
  const p = mt5 ? dealParts(e.body) : null;
  const extra = p && ([["Commission", p.commission], ["Swap", p.swap], [t("ថ្លៃ", "Fee"), p.fee]] as const).filter(([, v]) => v);
  return (
    <div className="deal">
      <div>
        <b>
          {mt5 ? side(e.title) : e.title} {p && side(p.side) !== side(e.title) && <Side name={p.side} volume={p.volume} />}
        </b>
        <small>{p ? ["Profit " + signed(p.profit), ...extra!.map(([k, v]) => k + " " + signed(v))].join(" · ") : e.body}</small>
      </div>
      <b className={tone(e.amount || 0)}>{signed(e.amount || 0)}</b>
      {!mt5 && <Actions t={t} e={e as Entry} edit={edit} remove={remove} />}
    </div>
  );
}

/** Every deal (or journal entry) of the period, or of one `day`: a table on a computer, lines under each day on a phone. */
export default function History({ t, rows, day: only = "", unit, mt5, waiting, note = "", edit, remove }: { t: T; rows: (Entry | Deal)[]; day?: string; unit: string; mt5: boolean; waiting: boolean; note?: string } & Change) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<"all" | "win" | "loss">("all");
  const [symbol, setSymbol] = useState("");
  const [turned, setTurned] = useState(0);
  const phone = useMedia("(max-width: 760px)");
  const q = query.toLowerCase().trim();
  const symbols = [...new Set(rows.filter((e) => !mt5 || /^(BUY|SELL)\b/.test(e.body)).map((e) => e.title).filter(Boolean))].sort(); // a separate commission posting has no symbol
  const chosen = symbols.includes(symbol) ? symbol : ""; // another month may not have it
  const found = rows
    .filter((e) => (!chosen || e.title === chosen) && (result === "all" || (result === "win" ? (e.amount || 0) > 0 : (e.amount || 0) < 0)) && (e.title + " " + side(e.body)).toLowerCase().includes(q))
    .map((e, i) => ({ e, i }))
    .sort((a, b) => (b.e.date || "").localeCompare(a.e.date || "") || a.i - b.i)
    .map((x) => x.e);
  const pages = Math.max(1, Math.ceil(found.length / PAGE));
  const page = Math.min(turned, pages - 1);
  const shown = found.slice(page * PAGE, (page + 1) * PAGE);
  const net = found.reduce((s, e) => s + Math.round((e.amount || 0) * 1e6), 0) / 1e6;
  const day = (date = "") => dayName(t, khDayStart(date));
  const groups = new Map<string, (Entry | Deal)[]>();
  for (const e of shown) groups.set(e.date || "", [...(groups.get(e.date || "") || []), e]);
  const money = (v: number | undefined) => <td className="num">{v == null ? "—" : v ? signed(v) : "0.00"}</td>;

  return (
    <section className="block trades">
      <div className="tradebar">
        <div className="finder">
          <Search size={18} />
          <input type="search" value={query} onChange={(e) => (setQuery(e.target.value), setTurned(0))} placeholder={mt5 ? t("ស្វែងរក XAUUSD, BUY…", "Search XAUUSD, BUY…") : t("ស្វែងរក…", "Search…")} aria-label={t("ស្វែងរកប្រវត្តិ", "Search history")} />
        </div>
        {symbols.length > 1 && (
          <select aria-label="Symbol" value={chosen} onChange={(e) => (setSymbol(e.target.value), setTurned(0))}>
            <option value="">{t("គ្រប់ Symbol", "All symbols")}</option>
            {symbols.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
        <Segments
          label={t("លទ្ធផល", "Result")}
          value={result}
          change={(v) => (setResult(v), setTurned(0))}
          choices={[
            ["all", t("ទាំងអស់", "All")],
            ["win", t("ចំណេញ", "Profit")],
            ["loss", t("ខាត", "Loss")],
          ]}
        />
        {only && (
          <a className="onlyday" href="#history" aria-label={t("បង្ហាញគ្រប់ថ្ងៃ", "Show every day")}>
            {dayName(t, khDayStart(only), "day")} {only.slice(0, 4)}
            <X size={15} aria-hidden="true" />
          </a>
        )}
        <div className="grow" />
        {!waiting && (
          <small className="found">
            {found.length} {mt5 ? t("ប្រតិបត្តិការ", "deals") : t("កំណត់ត្រា", "entries")} · <b className={tone(net)}>{signed(net)}</b> {unit}
          </small>
        )}
      </div>
      {!found.length ? (
        <p className="nothing">
          {waiting
            ? t("មិនទាន់ទទួលទិន្នន័យ", "Waiting for data")
            : rows.length
              ? t("គ្មានលទ្ធផលត្រូវនឹងការស្វែងរក", "Nothing matches")
              : only
                ? t("គ្មានកំណត់ត្រាសម្រាប់ថ្ងៃនេះទេ។", "Nothing recorded on this day.")
                : t("គ្មានកំណត់ត្រាក្នុងរយៈពេលនេះទេ។", "Nothing recorded in this period.")}
        </p>
      ) : phone ? (
        [...groups].map(([date, list]) => (
          <div key={date} className="tradeday">
            <h3>
              {day(date)}
              <b className={tone(list.reduce((s, e) => s + (e.amount || 0), 0))}>{signed(list.reduce((s, e) => s + Math.round((e.amount || 0) * 1e6), 0) / 1e6)}</b>
            </h3>
            {list.map((e, i) => (
              <DealRow key={e.id ?? i} t={t} e={e} mt5={mt5} edit={edit} remove={remove} />
            ))}
          </div>
        ))
      ) : (
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>{t("ថ្ងៃ", "Date")}</th>
                <th>Symbol</th>
                {mt5 ? (
                  <>
                    <th>{t("ប្រភេទ", "Type")}</th>
                    <th className="num">Volume</th>
                    <th className="num">Profit</th>
                    <th className="num">Commission</th>
                    <th className="num">Swap</th>
                    <th className="num">{t("ថ្លៃ", "Fee")}</th>
                  </>
                ) : (
                  <th>{t("កំណត់ចំណាំ", "Notes")}</th>
                )}
                <th className="num">{t("សុទ្ធ", "Net")}</th>
                {!mt5 && <th aria-label={t("សកម្មភាព", "Actions")} />}
              </tr>
            </thead>
            <tbody>
              {shown.map((e, i) => {
                const p = mt5 ? dealParts(e.body) : null;
                return (
                  <tr key={e.id ?? i}>
                    <td className="date">{day(e.date)}</td>
                    <td>
                      <b>{mt5 ? side(e.title) : e.title}</b>
                    </td>
                    {mt5 ? (
                      <>
                        <td>{p ? <Side name={p.side} /> : e.body}</td>
                        <td className="num">{p?.volume || "—"}</td>
                        {money(p?.profit)}
                        {money(p?.commission)}
                        {money(p?.swap)}
                        {money(p?.fee)}
                      </>
                    ) : (
                      <td className="notes">{e.body}</td>
                    )}
                    <td className={"num " + tone(e.amount || 0)}>
                      <b>{signed(e.amount || 0)}</b>
                    </td>
                    {!mt5 && (
                      <td className="rowactions">
                        <Actions t={t} e={e as Entry} edit={edit} remove={remove} />
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {note && <p className="hintline">{note}</p>}
      {pages > 1 && (
        <nav className="pager" aria-label={t("ទំព័រ", "Pages")}>
          <button className="ic" aria-label={t("ទំព័រមុន", "Previous page")} disabled={!page} onClick={() => setTurned(page - 1)}>
            <ChevronLeft />
          </button>
          <span aria-live="polite">
            {page * PAGE + 1}–{page * PAGE + shown.length} / {found.length}
          </span>
          <button className="ic" aria-label={t("ទំព័របន្ទាប់", "Next page")} disabled={page === pages - 1} onClick={() => setTurned(page + 1)}>
            <ChevronRight />
          </button>
        </nav>
      )}
    </section>
  );
}
