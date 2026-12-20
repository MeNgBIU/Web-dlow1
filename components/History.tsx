"use client";
import { Pencil, Search, Trash2 } from "lucide-react";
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
          {e.title} {p && <em>{[side(p.side), p.volume].filter(Boolean).join(" ")}</em>}
        </b>
        <small>{p ? ["Profit " + signed(p.profit), ...extra!.map(([k, v]) => k + " " + signed(v))].join(" · ") : e.body}</small>
      </div>
      <b className={tone(e.amount || 0)}>{signed(e.amount || 0)}</b>
      {!mt5 && <Actions t={t} e={e as Entry} edit={edit} remove={remove} />}
    </div>
  );
}

/** Every deal (or journal entry) of the month: a table on a computer, lines under each day on a phone. */
export default function History({ t, rows, unit, mt5, waiting, edit, remove }: { t: T; rows: (Entry | Deal)[]; unit: string; mt5: boolean; waiting: boolean } & Change) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<"all" | "win" | "loss">("all");
  const [all, setAll] = useState(false);
  const phone = useMedia("(max-width: 760px)");
  const q = query.toLowerCase().trim();
  const found = rows
    .filter((e) => (result === "all" || (result === "win" ? (e.amount || 0) > 0 : (e.amount || 0) < 0)) && (e.title + " " + side(e.body)).toLowerCase().includes(q))
    .map((e, i) => ({ e, i }))
    .sort((a, b) => (b.e.date || "").localeCompare(a.e.date || "") || a.i - b.i)
    .map((x) => x.e);
  const shown = all ? found : found.slice(0, PAGE);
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
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={mt5 ? t("ស្វែងរក XAUUSD, BUY…", "Search XAUUSD, BUY…") : t("ស្វែងរក…", "Search…")} aria-label={t("ស្វែងរកប្រវត្តិ", "Search history")} />
        </div>
        <Segments
          label={t("លទ្ធផល", "Result")}
          value={result}
          change={setResult}
          choices={[
            ["all", t("ទាំងអស់", "All")],
            ["win", t("ចំណេញ", "Profit")],
            ["loss", t("ខាត", "Loss")],
          ]}
        />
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
              : t("គ្មានកំណត់ត្រាក្នុងខែនេះទេ។", "Nothing recorded this month.")}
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
                      <b>{e.title}</b>
                    </td>
                    {mt5 ? (
                      <>
                        <td>{p ? side(p.side) : e.body}</td>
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
      {found.length > PAGE && (
        <button className="btn-flat more" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? t("បង្ហាញតិចវិញ", "Show less") : t(`បង្ហាញទាំងអស់ (${found.length})`, `Show all (${found.length})`)}
        </button>
      )}
    </section>
  );
}
