"use client";
// The connected MT5 accounts page: the banner, the status of an account, the panel "Connection & sync" and the dialog "Manage account".
// A check mark here always comes from the server's own answer. What was synced earlier is never shown as a working connection.
import { Check, CircleAlert, CircleCheck, Clock, Minus, RefreshCw, ShieldCheck, Trash2, Unplug, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { mt5Broker } from "@/lib/mt5Brokers";
import { accountLook, linkSteps, type AccountView, type StepState } from "@/lib/status";
import { clock, RefreshButton } from "./Analytics";
import { BrokerLogo, TypeBadge } from "./BrokerParts";
import { Help, HowItWorks, Unfold } from "./ConnectParts";
import { selfProblem } from "./SelfConnect";
import { Modal, Spinner, type T } from "./ui";

export type Action = "choose" | "refresh" | "disconnect" | "delete";

/** Every time on this page is Cambodia time, and says so. */
export const when = (ms: number | null) => (ms ? clock(ms) + " (UTC+7)" : "—");

export function AccountPill({ t, account, offline }: { t: T; account: AccountView; offline: boolean }) {
  const s = accountLook(account, offline);
  return (
    <em className={"statuspill " + s.tone} role="status" data-kind={s.kind}>
      {s.kind === "busy" && <Spinner />}
      {t(s.km, s.en)}
    </em>
  );
}

/** Logo, name, type, masked number and currency. */
export function AccountName({ t, account: a, as: Name = "h3", children }: { t: T; account: AccountView; as?: "h3" | "p"; children?: ReactNode }) {
  return (
    <header>
      <BrokerLogo name={a.broker} />
      <div>
        <Name className="accountname">
          {mt5Broker(a.broker).name} <TypeBadge real={a.real} /> {a.simulated && <b className="neg">SIMULATED</b>}
        </Name>
        <span className="num">
          {a.account} · {a.currency}
        </span>
      </div>
      {children}
    </header>
  );
}

export const Problem = ({ text }: { text: string }) => (
  <p className="mt5note bad" role="alert">
    <CircleAlert size={19} aria-hidden="true" />
    <span>{text}</span>
  </p>
);

/** Why an account is not up to date, and that the figures from before are kept. */
export function AccountNote({ t, account: a, offline }: { t: T; account: AccountView; offline: boolean }) {
  if (offline) return null; // the message above the list says it
  const code = a.status === "disconnected" ? "disconnected" : a.error;
  if (!code && a.status !== "stale") return null;
  return (
    <p className={"mt5note" + (a.status === "broker-error" ? " bad" : "")}>
      <CircleAlert size={19} aria-hidden="true" />
      <span>
        {code ? selfProblem(t, code) : t("សមកាលកម្មបន្ទាប់យឺតជាងកំណត់។ តួលេខខាងក្នុងអាចចាស់។", "The next sync is late, so the figures may be out of date.")}
        {a.status === "broker-error" && a.lastSync && " " + t("ទិន្នន័យនៃសមកាលកម្មជោគជ័យចុងក្រោយនៅដដែល។", "The data of the last successful sync is kept.")}
      </span>
    </p>
  );
}

/** Shown while the account it speaks of is really signed in, until the member closes it. */
export function ConnectedBanner({ t, account: a, several, close }: { t: T; account: AccountView; several: boolean; close: () => void }) {
  return (
    <div className="mt5banner" role="status">
      <CircleCheck size={26} aria-hidden="true" />
      <p>
        {t("បានភ្ជាប់គណនី MT5", "MT5 account connected")}
        {several && (
          <span className="num">
            {a.account} <TypeBadge real={a.real} />
          </span>
        )}
      </p>
      <button type="button" className="ic" aria-label={t("បិទសារនេះ", "Close this message")} onClick={close}>
        <X size={20} />
      </button>
    </div>
  );
}

const MARKS: Record<StepState, ReactNode> = {
  ok: <Check size={21} aria-hidden="true" />,
  wait: <Spinner />,
  bad: <CircleAlert size={20} aria-hidden="true" />,
  old: <Clock size={19} aria-hidden="true" />,
  off: <Minus size={20} aria-hidden="true" />,
};

/** What is true about one account at this moment, step by step. */
export function SyncPanel({ t, account: a, among, pick, offline }: { t: T; account: AccountView; among: AccountView[]; pick: (id: string) => void; offline: boolean }) {
  const s = linkSteps(a, offline);
  const unknown = t("មិនដឹងនៅពេលនេះ", "Not known at the moment");
  const rows: [StepState, string][] = [
    [
      s.signedIn,
      offline
        ? t("ការចូល MT5៖ ", "MT5 sign-in: ") + unknown.toLowerCase()
        : {
            ok: t("បានចូល MT5", "Signed in to MT5"),
            wait: t("កំពុងចូល MT5…", "Signing in to MT5…"),
            bad: t("ម៉ាស៊ីន MT5 មិនឆ្លើយតប", "The MT5 server is not answering"),
            old: "",
            off: t("មិនទាន់ចូល MT5 នៅពេលនេះ", "Not signed in to MT5 now"),
          }[s.signedIn],
    ],
    [
      s.readOnly,
      s.readOnly === "ok"
        ? t("បានបញ្ជាក់សិទ្ធិ Investor", "Investor access confirmed")
        : s.readOnly === "wait"
          ? t("កំពុងពិនិត្យសិទ្ធិ Investor…", "Checking investor access…")
          : t("សិទ្ធិ Investor ត្រូវពិនិត្យរាល់ពេលចូល", "Investor access is checked at every sign-in"),
    ],
    [
      s.history,
      {
        ok: t("បានអានប្រវត្តិជួញដូរ", "Trade history read"),
        wait: t("កំពុងអានប្រវត្តិជួញដូរ…", "Reading the trade history…"),
        bad: t("សមកាលកម្មចុងក្រោយមិនបានជោគជ័យ", "The last sync failed"),
        old: t("ប្រវត្តិដែលបានរក្សាទុកត្រឹម ", "Stored history up to ") + when(a.lastSync),
        off: t("មិនទាន់មានប្រវត្តិជួញដូរ", "No trade history read yet"),
      }[s.history],
    ],
  ];
  return (
    <section className="syncpanel" aria-label={t("ការភ្ជាប់ និងសមកាលកម្ម", "Connection & sync")}>
      <h2>{t("ការភ្ជាប់ និងសមកាលកម្ម", "Connection & sync")}</h2>
      {among.length > 1 && (
        <select className="syncwhose" aria-label={t("គណនីដែលបង្ហាញ", "Account shown")} value={a.id} onChange={(e) => pick(e.target.value)}>
          {among.map((x) => (
            <option key={x.id} value={x.id}>
              {x.account} · {x.currency} · {x.real ? "REAL" : "DEMO"}
            </option>
          ))}
        </select>
      )}
      <ul className="syncsteps">
        {rows.map(([state, text], i) => (
          <li key={i} data-state={state}>
            {MARKS[state]}
            <span>{text}</span>
          </li>
        ))}
      </ul>
      <div className="syncsafe">
        <i aria-hidden="true">
          <ShieldCheck size={24} />
        </i>
        <div>
          <h3>{t("ចូលមើលតែប៉ុណ្ណោះ (Investor)", "Investor access only")}</h3>
          <p>{t("វិភាគគណនីរបស់អ្នក ដោយមិនដាក់ការជួញដូរ។", "Analyze your account without placing trades.")}</p>
          <Unfold look="link" title={t("របៀបដែលការភ្ជាប់នេះដំណើរការ", "How this connection works")}>
            <HowItWorks t={t} />
          </Unfold>
        </div>
      </div>
      <Help t={t} title={t("ត្រូវការជំនួយ?", "Need help?")} />
    </section>
  );
}

/** Everything that can be done with one account. What ends something asks first; Remove also wants a tick, because the history goes with it. */
export function ManageAccount({
  t,
  account: a,
  offline,
  doing,
  reading,
  until,
  problem,
  act,
  reconnect,
  close,
}: {
  t: T;
  account: AccountView;
  offline: boolean;
  doing?: Action;
  reading: boolean;
  until: number;
  problem: string;
  act: (action: Action, a: AccountView) => Promise<boolean>;
  reconnect?: () => void;
  close: () => void;
}) {
  const [ask, setAsk] = useState<"" | "disconnect" | "delete">("");
  const [sure, setSure] = useState(false);
  const self = a.provider === "self-hosted";
  const start = (what: typeof ask) => {
    setSure(false);
    setAsk(what);
  };
  const facts: [string, ReactNode][] = [
    ["Broker", mt5Broker(a.broker).name],
    [t("លេខគណនី", "Account number"), a.account],
    [t("ប្រភេទគណនី", "Account type"), <TypeBadge key="type" real={a.real} />],
    [t("រូបិយប័ណ្ណ", "Currency"), a.currency],
    ["Trading server", a.server],
    [t("ស្ថានភាព", "Status"), <AccountPill key="status" t={t} account={a} offline={offline} />],
    [t("សមកាលកម្មជោគជ័យចុងក្រោយ", "Last successful sync"), when(a.lastSync)],
  ];
  if (a.sessionEnds) facts.push([t("ការភ្ជាប់នេះចប់យ៉ាងយូរនៅ", "This session ends at the latest"), when(a.sessionEnds)]);
  return (
    <Modal title={t("គ្រប់គ្រងគណនី", "Manage account")} close={close} sheet>
      <div className="managed">
        <AccountName t={t} account={a} as="p" />
        {ask ? (
          <div className="manageask" role="group" aria-labelledby="mt5-ask" key={ask}>
            <h3 id="mt5-ask">{ask === "delete" ? t("លុបគណនីនេះ និងប្រវត្តិរបស់វា?", "Remove this account and its history?") : t("ផ្ដាច់គណនីនេះ?", "Disconnect this account?")}</h3>
            {ask === "delete" ? (
              <>
                <p>
                  {t(
                    "ប្រវត្តិជួញដូរ និង P&L ទាំងអស់ដែលបាននាំចូលពីគណនីនេះ ក៏ត្រូវបានលុបចេញពីគេហទំព័រដែរ។ អ្នកមិនអាចយកវាមកវិញដោយខ្លួនឯងបានទេ។ គណនីនៅ Broker មិនប៉ះពាល់ទេ។",
                    "All trade history and P&L imported from this account is deleted from the website too. You cannot bring it back yourself. The account at the broker is not affected.",
                  )}
                </p>
                {self && a.live && <p>{t("ចង់បញ្ឈប់ការភ្ជាប់ តែរក្សាប្រវត្តិ? សូមប្រើ «ផ្ដាច់» ជំនួសវិញ។", "Only want to end the connection and keep the history? Use Disconnect instead.")}</p>}
                <label className="managesure">
                  <input type="checkbox" checked={sure} disabled={!!doing} onChange={(e) => setSure(e.target.checked)} />
                  <span>{t("ខ្ញុំយល់ថា ប្រវត្តិនៃគណនីនេះនឹងត្រូវបានលុប។", "I understand that the history of this account is deleted.")}</span>
                </label>
              </>
            ) : (
              <p>{t("ប្រវត្តិនៅដដែល ប៉ុន្តែលែងធ្វើបច្ចុប្បន្នភាព។ ដើម្បីភ្ជាប់ម្ដងទៀត អ្នកត្រូវបញ្ចូល Investor Password ម្ដងទៀត។", "The history is kept, but no longer updated. To connect again you have to enter the investor password again.")}</p>
            )}
            <div className="manageacts">
              <button type="button" className="outline" autoFocus disabled={!!doing} onClick={() => start("")}>
                {t("ទេ រក្សាទុក", "No, keep it")}
              </button>
              <button type="button" className="outline neg" disabled={!!doing || (ask === "delete" && !sure)} aria-busy={doing === ask} onClick={async () => (await act(ask, a)) && start("")}>
                {doing === ask && <Spinner />}
                {ask === "delete" ? t("បាទ/ចាស លុប", "Yes, remove") : t("បាទ/ចាស ផ្ដាច់", "Yes, disconnect")}
              </button>
            </div>
          </div>
        ) : (
          <>
            <dl className="managefacts">
              {facts.map(([name, value]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <AccountNote t={t} account={a} offline={offline} />
            <div className="manageacts">
              {self && a.live && <RefreshButton t={t} busy={reading} until={until} refresh={() => act("refresh", a)} />}
              {reconnect && (
                <button type="button" className="outline" onClick={reconnect}>
                  <RefreshCw size={17} aria-hidden="true" /> {t("ភ្ជាប់ម្ដងទៀត", "Reconnect")}
                </button>
              )}
              {self && a.live && (
                <button type="button" className="outline" disabled={!!doing} onClick={() => start("disconnect")}>
                  <Unplug size={17} aria-hidden="true" /> {t("ផ្ដាច់", "Disconnect")}
                </button>
              )}
              <button type="button" className="outline neg" disabled={!!doing} onClick={() => start("delete")}>
                <Trash2 size={17} aria-hidden="true" /> {t("លុបគណនី", "Remove account")}
              </button>
            </div>
          </>
        )}
        {problem && <Problem text={problem} />}
      </div>
    </Modal>
  );
}
