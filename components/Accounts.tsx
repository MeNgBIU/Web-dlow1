"use client";
import { CalendarDays, Plus, RefreshCw, Settings } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { mt5Post, sessionOf, type Session } from "@/lib/data";
import { mt5Broker } from "@/lib/mt5Brokers";
import type { AccountView } from "@/lib/status";
import { AccountName, AccountNote, AccountPill, ManageAccount, Problem, when, type Action } from "./AccountParts";
import { RefreshButton } from "./Analytics";
import SelfConnect, { selfProblem } from "./SelfConnect";
import { Waiting } from "./Parts";
import { Spinner, type T } from "./ui";

type SetSession = (s: Session | null, keepOpen?: boolean) => void;
/** The server takes no more than this (MAX_ACCOUNTS in lib/server/mt5host.ts). It checks the number itself. */
const MOST = 10;
export const mayAdd = (list: AccountView[] | null) => !!list && list.filter((a) => a.status !== "unsupported-broker").length < MOST;

/** The member's linked accounts, asked for again every few seconds, faster while one is being read. Null: no answer yet. */
export function useAccounts(on: boolean) {
  const [list, setList] = useState<AccountView[] | null>(null);
  const [failed, setFailed] = useState(false);
  const alive = useRef(true);
  const load = useCallback(async () => {
    const j = await fetch("/api/mt5/accounts", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    if (alive.current) {
      setFailed(!j);
      if (j) setList(j.accounts);
    }
    return (j?.accounts as AccountView[]) || null;
  }, []);
  const reading = !!list?.some((a) => a.status === "queued" || a.status === "synchronizing" || a.status === "connecting" || (a.live && a.status === "connected"));
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  useEffect(() => {
    if (!on) return;
    load();
    const timer = setInterval(load, reading ? 1500 : 5000);
    return () => clearInterval(timer);
  }, [on, reading, load]);
  return { list, failed, load };
}

/**
 * The linked accounts as cards. Each has its own status, its own buttons and its own waiting: nothing one of them does shows on another.
 * `picked`: whose steps the panel beside the list shows (only on the page, and only with more than one).
 */
export function AccountCards({
  t,
  session,
  set,
  list,
  failed,
  load,
  reconnect,
  picked,
  pick,
}: {
  t: T;
  session: Session | null;
  set: SetSession;
  list: AccountView[] | null;
  failed: boolean;
  load: () => Promise<AccountView[] | null>;
  reconnect: (a: AccountView) => void;
  picked?: string;
  pick?: (id: string) => void;
}) {
  const [managed, setManaged] = useState(""); // whose Manage dialog is open
  const [problem, setProblem] = useState({ id: "", text: "" });
  const [doing, setDoing] = useState<Record<string, Action | undefined>>({}); // what the server has not answered yet, for each account
  const [cool, setCool] = useState<Record<string, number>>({}); // when each account may be refreshed again
  const now = useRef(session);
  now.current = session;
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  const choosing = Object.values(doing).includes("choose");
  const running = useRef(new Map<string, Action>()); // the same as `doing`, known at once: two presses in one moment send one request

  async function act(action: Action, a: AccountView) {
    if (running.current.has(a.id) || [...running.current.values()].includes("choose")) return false;
    running.current.set(a.id, action);
    setProblem({ id: "", text: "" });
    setDoing((d) => ({ ...d, [a.id]: action }));
    const r = await mt5Post(action, { account: a.id, ...(action === "refresh" ? { month: "" } : {}) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    running.current.delete(a.id);
    setDoing((d) => ({ ...d, [a.id]: undefined }));
    if (!r?.ok) {
      if (r?.status === 404) load(); // removed somewhere else in the meantime
      const text = !r ? selfProblem(t, "network") : r.status === 401 ? selfProblem(t, "sign-in required") : t("មិនអាចធ្វើបាន។ សូមព្យាយាមម្ដងទៀត។", "That did not work. Please try again.");
      setProblem({ id: a.id, text });
      return false;
    }
    if (action === "refresh") setCool((all) => ({ ...all, [a.id]: Date.now() + (j?.wait || 30) * 1000 }));
    window.dispatchEvent(new Event("atc:accounts")); // the calendar behind a dialog shows the new status at once
    if (action === "choose") {
      // The server has stored the choice. The session goes first, so the calendar never opens with the account from before.
      set(sessionOf(a), !alive.current);
      if (alive.current) location.hash = "calendar"; // not when the member has gone to another page in the meantime
      return true;
    }
    const left = (await load()) ?? list?.filter((x) => x.id !== a.id);
    if (action === "delete" && a.id === now.current?.id) set(left?.[0] ? sessionOf(left[0]) : null, true);
    return true;
  }

  if (!list) return failed ? <Problem text={selfProblem(t, "network")} /> : <Waiting t={t} rows={3} />;
  const open = list.find((a) => a.id === managed);
  const mayReconnect = (a: AccountView) => a.provider === "self-hosted" && !a.live && a.status !== "connecting" && !a.status.startsWith("unsupported-");
  const waits = (a: AccountView) => doing[a.id] === "refresh" || a.status === "queued" || a.status === "synchronizing";
  return (
    <>
      {failed && <Problem text={selfProblem(t, "network") + " " + t("ខាងក្រោមជាស្ថានភាពដែលបានទទួលចុងក្រោយ។", "Below is what was received last.")} />}
      {list.map((a) => (
        <article
          className={"linkedaccount" + (picked === a.id ? " picked" : "")}
          key={a.id}
          data-account={a.id}
          aria-label={`${mt5Broker(a.broker).name} ${a.account} ${a.real ? "REAL" : "DEMO"}`}
          onClick={pick && (() => pick(a.id))}
        >
          <AccountName t={t} account={a}>
            <AccountPill t={t} account={a} offline={failed} />
          </AccountName>
          <dl>
            <div>
              <dt>Trading server</dt>
              <dd>{a.server}</dd>
            </div>
            <div>
              <dt>{t("សមកាលកម្មជោគជ័យចុងក្រោយ", "Last successful sync")}</dt>
              <dd>{when(a.lastSync)}</dd>
            </div>
            <div>
              <dt>{t("សមកាលកម្មបន្ទាប់", "Next sync")}</dt>
              <dd>{when(a.nextSync)}</dd>
            </div>
          </dl>
          <AccountNote t={t} account={a} offline={failed} />
          <div className="accountacts">
            <button className="primary" disabled={!!doing[a.id] || choosing} aria-busy={doing[a.id] === "choose"} onClick={() => act("choose", a)}>
              {doing[a.id] === "choose" ? <Spinner /> : <CalendarDays size={18} aria-hidden="true" />}
              {t("មើលប្រតិទិន P&L", "View P&L calendar")}
            </button>
            {a.live && a.provider === "self-hosted" && <RefreshButton t={t} busy={waits(a)} until={cool[a.id] || 0} refresh={() => act("refresh", a)} />}
            {mayReconnect(a) && (
              <button className="outline" disabled={!!doing[a.id]} onClick={() => reconnect(a)}>
                <RefreshCw size={17} aria-hidden="true" />
                {t("ភ្ជាប់ម្ដងទៀត", "Reconnect")}
              </button>
            )}
            <button className="outline manage" aria-haspopup="dialog" onClick={() => setManaged(a.id)}>
              <Settings size={17} aria-hidden="true" />
              {t("គ្រប់គ្រងគណនី", "Manage account")}
            </button>
          </div>
          {problem.id === a.id && !open && <Problem text={problem.text} />}
        </article>
      ))}
      {open && (
        <ManageAccount
          key={open.id}
          t={t}
          account={open}
          offline={failed}
          doing={doing[open.id]}
          reading={waits(open)}
          until={cool[open.id] || 0}
          problem={problem.id === open.id ? problem.text : ""}
          act={act}
          reconnect={
            mayReconnect(open)
              ? () => {
                  setManaged("");
                  reconnect(open);
                }
              : undefined
          }
          close={() => setManaged("")}
        />
      )}
    </>
  );
}

/** The linked accounts inside a dialog. `start`: the account to reconnect at once. */
export function LinkedAccounts({ t, session, set, start }: { t: T; session: Session; set: SetSession; start?: string }) {
  const { list, failed, load } = useAccounts(true);
  const [form, setForm] = useState<AccountView | "new" | null>(null);
  const started = useRef(false);
  useEffect(() => {
    if (!list || started.current) return;
    started.current = true;
    if (start) setForm(list.find((a) => a.id === start) ?? null);
  }, [list, start]);
  if (form) return <SelfConnect t={t} set={set} again={form === "new" ? undefined : form} />;
  return (
    <>
      <AccountCards t={t} session={session} set={set} list={list} failed={failed} load={load} reconnect={setForm} />
      {mayAdd(list) && (
        <button className="outline" onClick={() => setForm("new")}>
          <Plus size={17} /> {t("បន្ថែមគណនី MT5", "Add an MT5 account")}
        </button>
      )}
    </>
  );
}
