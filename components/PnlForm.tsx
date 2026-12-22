"use client";
// One hand-written P&L entry: add or change. It is kept in the member's own journal and never touches the history read from MT5.
import { useState } from "react";
import type { Entry } from "./Calendar";
import { Segments } from "./Parts";
import { Modal, Spinner, type T } from "./ui";

const LIMIT = 1e10; // the server's own limit
type Field = "date" | "title" | "amount";

export default function PnlForm({ t, entry, busy, error, store, close }: { t: T; entry: Entry; busy: boolean; error: string; store: (e: Entry) => void; close: () => void }) {
  const changing = !!entry.created;
  const [currency, setCurrency] = useState(entry.currency || "USD");
  const [wrong, setWrong] = useState<Partial<Record<Field, string>>>({});

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const f = new FormData(form);
    const text = (k: string) => String(f.get(k) || "").trim();
    const amount = Number(text("amount"));
    const bad: typeof wrong = {};
    if (!/^20\d{2}-\d{2}-\d{2}$/.test(text("date"))) bad.date = t("សូមជ្រើសកាលបរិច្ឆេទ។", "Choose a date.");
    if (!text("title")) bad.title = t("សូមបំពេញ Symbol។", "Enter a symbol.");
    if (!text("amount") || !Number.isFinite(amount) || Math.abs(amount) > LIMIT) bad.amount = t("សូមបំពេញចំនួន ឧ. 25.50 ឬ -10។", "Enter an amount, for example 25.50 or -10.");
    setWrong(bad);
    const first = Object.keys(bad)[0];
    if (first) return form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    store({ ...entry, date: text("date"), title: text("title"), amount, currency, body: text("body") });
  }
  const field = (name: Field) => ({ name, "aria-invalid": !!wrong[name] || undefined, "aria-describedby": wrong[name] ? "bad-" + name : undefined });
  const why = (name: Field) => wrong[name] && <small className="neg" id={"bad-" + name}>{wrong[name]}</small>;

  return (
    <Modal sheet title={changing ? t("កែប្រែ P&L", "Edit P&L") : t("បន្ថែម P&L", "Add P&L")} close={close}>
      <form className="pnlform" onSubmit={submit} noValidate>
        <div className="two">
          <label className="field">
            {t("កាលបរិច្ឆេទ", "Date")}
            <input type="date" defaultValue={entry.date} {...field("date")} />
            {why("date")}
          </label>
          <label className="field">
            Symbol
            <input maxLength={160} autoComplete="off" defaultValue={entry.title} {...field("title")} />
            {why("title")}
          </label>
        </div>
        <div className="two">
          <label className="field">
            {t("ចំណេញខាតសុទ្ធ", "Net P&L")} ({currency})
            <input type="number" inputMode="text" autoFocus step="0.01" placeholder="0.00" defaultValue={entry.amount} {...field("amount")} />
            {why("amount")}
          </label>
          <div className="field">
            {t("រូបិយប័ណ្ណ", "Currency")}
            {changing ? <b className="fixed">{currency}</b> : <Segments label={t("រូបិយប័ណ្ណ", "Currency")} value={currency} change={setCurrency} choices={[["USD", "USD"], ["USC", "USC"]]} />}
          </div>
        </div>
        <label className="field">
          {t("កំណត់ចំណាំ (បើមាន)", "Notes (optional)")}
          <textarea maxLength={5000} rows={3} name="body" defaultValue={entry.body} />
        </label>
        <small>
          {t("រក្សាទុកតែក្នុងកំណត់ត្រាដោយដៃរបស់អ្នក។ មិនប៉ះពាល់ប្រវត្តិពី MT5 ទេ។", "Kept in your manual journal only. History from MT5 is never changed.")}
          {currency === "USC" && " 100 USC = 1 USD."}
        </small>
        {error && (
          <p className="warning flat" role="alert">
            {error}
          </p>
        )}
        <div className="formacts">
          <button type="button" className="outline" onClick={close} disabled={busy}>
            {t("បោះបង់", "Cancel")}
          </button>
          <button className="primary" disabled={busy} aria-busy={busy}>
            {busy && <Spinner />}
            {busy ? t("កំពុងរក្សាទុក…", "Saving…") : t("រក្សាទុក", "Save")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
