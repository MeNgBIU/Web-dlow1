"use client";
import { ShieldCheck } from "lucide-react";
import type { Session } from "@/lib/data";
import { ConnectForm } from "./Connect";
import type { T } from "./ui";

/** The MT5 accounts as a page: the linked accounts, or the ways to connect the first one. */
export default function AccountsPage({ t, session, set }: { t: T; session: Session | null; set: (s: Session | null, keepOpen?: boolean) => void }) {
  return (
    <div className="scrollpage">
      <div className="inner narrow">
        {!session && (
          <header className="lead">
            <h2>{t("ភ្ជាប់គណនី MetaTrader 5", "Connect a MetaTrader 5 account")}</h2>
            <p>{t("មើលចំណេញខាត និងប្រវត្តិជួញដូររបស់អ្នកនៅទីនេះ។ គេហទំព័រអានទិន្នន័យតែប៉ុណ្ណោះ។", "See your profit, loss and trade history here. The website only reads the account.")}</p>
          </header>
        )}
        <section className={session?.provider === "self-hosted" ? "accountpage" : "block padded accountpage"}>
          <ConnectForm t={t} session={session} set={set} />
        </section>
        {session && (
          <p className="reassure">
            <ShieldCheck size={18} />
            {t("អានតែប៉ុណ្ណោះ៖ គេហទំព័រមិនអាចជួញដូរ ដាក់ ឬដកប្រាក់បានទេ។", "Read only: the website cannot trade, deposit or withdraw.")}
          </p>
        )}
      </div>
    </div>
  );
}
