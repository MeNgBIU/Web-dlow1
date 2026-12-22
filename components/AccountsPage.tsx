"use client";
import { ChevronLeft, Plus } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { load as stored, save, type Session } from "@/lib/data";
import type { AccountView } from "@/lib/status";
import { ConnectedBanner, SyncPanel } from "./AccountParts";
import { AccountCards, mayAdd, useAccounts } from "./Accounts";
import { ConnectForm } from "./Connect";
import { Benefits, ConnectArt, Help } from "./ConnectParts";
import { Segments, Waiting } from "./Parts";
import SelfConnect from "./SelfConnect";
import type { T } from "./ui";

type Show = "all" | "real" | "demo";

/** The MT5 accounts as a page: the form to connect one, or the connected accounts. A guest may look at the form. */
export default function AccountsPage({ t, session, checked, set, signIn }: { t: T; session: Session | null; checked: boolean; set: (s: Session | null, keepOpen?: boolean) => void; signIn: () => void }) {
  const self = session?.provider === "self-hosted";
  const [form, setForm] = useState<AccountView | "new" | null>(null);
  const [show, setShow] = useState<Show>("all");
  const [picked, setPicked] = useState(""); // whose steps are shown; without a choice, the account of the P&L calendar
  const { list, failed, load } = useAccounts(self);
  const live = async (s: Session) => {
    set(s, true);
    await load(); // first the list with the new account, so that no other one is shown as just connected
    setForm(null);
    setShow("all");
    setPicked(s.id || "");
    save("mt5told", stored<string[]>("mt5told", []).filter((id) => id !== s.id)); // a new sign-in is announced again
  };
  if (!checked || (self && !form && !list && !failed))
    return (
      <Frame>
        <section className="mt5card">
          <Waiting t={t} rows={5} />
        </section>
      </Frame>
    );
  if (self && !form && list?.length !== 0)
    return (
      <Frame key="linked">
        <Linked t={t} session={session} set={set} list={list} failed={failed} load={load} show={show} setShow={setShow} picked={picked || session.id || ""} pick={setPicked} open={setForm} />
      </Frame>
    );
  const again = form && form !== "new" ? form : undefined;
  return (
    <Frame>
      <header className="mt5head">
        <div>
          {self && form && (
            <button className="btn-flat back" onClick={() => setForm(null)}>
              <ChevronLeft size={18} /> {t("ត្រឡប់ទៅគណនីរបស់ខ្ញុំ", "Back to my accounts")}
            </button>
          )}
          <h2>{again ? t("ភ្ជាប់គណនី MT5 ម្ដងទៀត", "Reconnect your MT5 account") : t("ភ្ជាប់គណនី MT5 របស់អ្នក", "Connect your MT5 account")}</h2>
          <p>{t("ធ្វើសមកាលកម្មប្រវត្តិជួញដូរ និង P&L របស់អ្នក។", "Sync your trade history and P&L.")}</p>
        </div>
      </header>
      <div className="mt5cols">
        <section className="mt5card">
          {self ? <SelfConnect key={again?.id ?? "new"} t={t} set={set} again={again} signIn={signIn} live={live} /> : <ConnectForm t={t} session={session} set={set} signIn={signIn} live={live} />}
        </section>
        <aside className="mt5card mt5side">
          <div className="mt5about">
            <ConnectArt t={t} />
            <Benefits t={t} />
          </div>
          <Help t={t} />
        </aside>
      </div>
    </Frame>
  );
}

/** Its key changes with what it shows, so each starts at the top. */
const Frame = ({ children }: { children: ReactNode }) => (
  <div className="scrollpage mt5scroll">
    <div className="inner">
      <div className="mt5page accountpage">{children}</div>
    </div>
  </div>
);

/** What a member sees once an account is linked. The page has the only heading: `mt5linked` takes the one in the top bar away. */
function Linked({
  t,
  session,
  set,
  list,
  failed,
  load,
  show,
  setShow,
  picked,
  pick,
  open,
}: {
  t: T;
  session: Session;
  set: (s: Session | null, keepOpen?: boolean) => void;
  list: AccountView[] | null;
  failed: boolean;
  load: () => Promise<AccountView[] | null>;
  show: Show;
  setShow: (s: Show) => void;
  picked: string;
  pick: (id: string) => void;
  open: (form: AccountView | "new") => void;
}) {
  const all = list ?? [];
  const several = all.length > 1;
  const kinds = { all, real: all.filter((a) => a.real), demo: all.filter((a) => !a.real) };
  const seen = several ? kinds[show] : all;
  const account = seen.find((a) => a.id === picked) ?? seen[0];
  // The accounts whose message was closed. One that is no longer signed in leaves the list, so its next connection is announced again.
  const [closed, setClosed] = useState<string[]>(() => stored("mt5told", []));
  const ended = all.filter((a) => !a.live && closed.includes(a.id)).map((a) => a.id);
  const tell = (ids: string[]) => {
    setClosed(ids);
    save("mt5told", ids);
  };
  useEffect(() => {
    if (ended.length) tell(closed.filter((id) => !ended.includes(id)));
  });
  const good = account?.live && !failed && ["connected", "queued", "synchronizing", "synced"].includes(account.status);
  const count = (km: string, en: string, n: number) => `${t(km, en)} (${n})`;
  return (
    <>
      <header className="mt5head mt5linked">
        <div>
          <h1>{t("គណនី MT5", "MT5 accounts")}</h1>
          <p>{t("គ្រប់គ្រងគណនីដែលបានភ្ជាប់ និងសមកាលកម្មរបស់អ្នក។", "Manage your connected accounts and synchronization.")}</p>
        </div>
        {mayAdd(list) && (
          <button className="primary" onClick={() => open("new")}>
            <Plus size={20} aria-hidden="true" /> {t("ភ្ជាប់គណនីមួយទៀត", "Connect another account")}
          </button>
        )}
      </header>
      {good && !closed.includes(account.id) && <ConnectedBanner t={t} account={account} several={several} close={() => tell([...closed, account.id])} />}
      <div className="mt5cols linked">
        <section className="mt5card mt5list" aria-labelledby="mt5-list">
          <div className="mt5listhead">
            <h2 id="mt5-list">{t("គណនីដែលបានភ្ជាប់", "Connected accounts")}</h2>
            {several && (
              <Segments
                label={t("ប្រភេទគណនី", "Account type")}
                value={show}
                change={setShow}
                choices={[
                  ["all", count("គណនីទាំងអស់", "All accounts", all.length)],
                  ["real", count("Real", "Real", kinds.real.length)],
                  ["demo", count("Demo", "Demo", kinds.demo.length)],
                ]}
              />
            )}
          </div>
          <AccountCards t={t} session={session} set={set} list={list && seen} failed={failed} load={load} reconnect={open} picked={seen.length > 1 ? account?.id : undefined} pick={several ? pick : undefined} />
          {several && !seen.length && <p className="mt5none">{show === "real" ? t("មិនមានគណនី Real ទេ។", "No real account is linked.") : t("មិនមានគណនី Demo ទេ។", "No demo account is linked.")}</p>}
        </section>
        <aside className="mt5card mt5side">{account ? <SyncPanel t={t} account={account} among={seen} pick={pick} offline={failed} /> : <Help t={t} title={t("ត្រូវការជំនួយ?", "Need help?")} />}</aside>
      </div>
    </>
  );
}
