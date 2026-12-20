"use client";
import { Check, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { mt5Post, sessionOf, type Session } from "@/lib/data";
import type { AccountView } from "@/lib/status";
import { clock, StatusPill } from "./Analytics";
import { BrokerLogo, TypeBadge } from "./BrokerParts";
import SelfConnect from "./SelfConnect";
import type { T } from "./ui";

/** The member's linked MT5 accounts: switch, reconnect, disconnect, delete, add another. */
export default function Accounts({ t, session, set, start }: { t: T; session: Session; set: (s: Session | null, keepOpen?: boolean) => void; start?: string }) {
  const [list, setList] = useState<AccountView[] | null>(null);
  const [form, setForm] = useState<AccountView | "new" | null>(null);
  const [asking, setAsking] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const j = await fetch("/api/mt5/accounts", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    if (j) setList(j.accounts);
    return (j?.accounts as AccountView[]) || null;
  }
  useEffect(() => {
    load().then((l) => start && setForm(l?.find((a) => a.id === start) || null));
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [start]);

  async function act(action: string, a: AccountView) {
    setError("");
    const r = await mt5Post(action, { account: a.id }).catch(() => null);
    if (!r?.ok) return setError(t("មិនអាចធ្វើបាន។ សូមព្យាយាមម្ដងទៀត។", "That did not work. Please try again."));
    setAsking("");
    window.dispatchEvent(new Event("atc:accounts")); // the calendar behind this dialog shows the new status at once
    const left = await load();
    if (action === "choose") set(sessionOf(a));
    if (action === "delete" && a.id === session.id) set(left?.[0] ? sessionOf(left[0]) : null, true);
  }

  if (form) return <SelfConnect t={t} set={set} others={null} again={form === "new" ? undefined : form} />;
  return (
    <>
      {!list && <p className="muted">…</p>}
      {list?.map((a) => (
        <div className="linkedaccount" key={a.id}>
          <button className="option" aria-pressed={a.id === session.id} onClick={() => act("choose", a)}>
            <BrokerLogo name={a.broker} />
            <span>
              <b className="accountname">
                {a.broker} <TypeBadge real={a.real} /> {a.simulated && <b className="neg">SIMULATED</b>}
              </b>
              <small>{a.server}</small>
              <small>
                {a.account} · {a.currency}
              </small>
              <small>
                {t("សមកាលកម្មចុងក្រោយ", "Last sync")}: {a.lastSync ? clock(a.lastSync) + " · UTC+7" : "—"}
              </small>
              <StatusPill t={t} account={a} />
            </span>
            {a.id === session.id && <Check size={18} />}
          </button>
          {asking === a.id ? (
            <p className="warning flat">
              {t("លុបគណនីនេះ និងប្រវត្តិដែលបានរក្សាទុកទាំងអស់ពីគេហទំព័រ? គណនីនៅ Broker មិនប៉ះពាល់ទេ។", "Delete this account and all of its stored history from the website? The account at the broker is not affected.")}
              <span className="actions">
                <button className="outline neg" onClick={() => act("delete", a)}>
                  {t("លុប", "Delete")}
                </button>
                <button className="outline" onClick={() => setAsking("")}>
                  {t("ទេ", "Keep")}
                </button>
              </span>
            </p>
          ) : (
            <div className="actions">
              {a.live
                ? a.provider === "self-hosted" && (
                    <button className="outline" onClick={() => act("disconnect", a)}>
                      {t("ផ្ដាច់", "Disconnect")}
                    </button>
                  )
                : a.status !== "unsupported-server" && (
                    <button className="outline" onClick={() => setForm(a)}>
                      {t("ភ្ជាប់ម្ដងទៀត", "Reconnect")}
                    </button>
                  )}
              <button className="outline" onClick={() => setAsking(a.id)}>
                <Trash2 size={15} /> {t("លុប", "Delete")}
              </button>
            </div>
          )}
        </div>
      ))}
      {error && (
        <small className="neg" role="alert">
          {error}
        </small>
      )}
      <button className="primary" onClick={() => setForm("new")}>
        <Plus size={17} /> {t("បន្ថែមគណនី MT5", "Add an MT5 account")}
      </button>
      <small>{t("ផ្ដាច់ = បញ្ចប់ការភ្ជាប់ តែរក្សាប្រវត្តិ។ លុប = លុបប្រវត្តិដែរ។", "Disconnect ends the session and keeps the history. Delete removes the history too.")}</small>
    </>
  );
}
