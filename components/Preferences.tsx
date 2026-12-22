"use client";
import { ChartCandlestick, ChevronRight, CircleQuestionMark, CircleUserRound, Info, LogOut, PlugZap, ShieldCheck, Star } from "lucide-react";
import type { Person, Session } from "@/lib/data";
import type { ThemeId } from "@/lib/themes";
import Avatar from "./Avatar";
import { Themes } from "./Connect";
import { Segments } from "./Parts";
import type { T } from "./ui";

/** Settings on one page: look, language, chart, account. Everything here is kept in this browser. */
export default function Preferences({
  t,
  khmer,
  setLanguage,
  theme,
  setTheme,
  source,
  session,
  person,
  open,
  profile,
}: {
  t: T;
  khmer: boolean;
  setLanguage: (km: boolean) => void;
  theme: ThemeId;
  setTheme: (id: ThemeId) => void;
  source: string;
  session: Session | null;
  person: Person | null;
  open: (dialog: string) => void;
  /** A guest is asked to sign in instead of going to the account page. */
  profile: (e: React.MouseEvent) => void;
}) {
  return (
    <div className="scrollpage">
      <div className="inner narrow settings">
        <section className="block padded">
          <h2>{t("រូបរាង", "Appearance")}</h2>
          <Themes t={t} id={theme} choose={setTheme} />
        </section>
        <section className="block padded row">
          <h2>{t("ភាសា", "Language")}</h2>
          <Segments
            label={t("ភាសា", "Language")}
            value={khmer ? "km" : "en"}
            change={(v) => setLanguage(v === "km")}
            choices={[
              ["km", "ខ្មែរ"],
              ["en", "English"],
            ]}
          />
        </section>
        <section className="block">
          <button className="option" onClick={() => open("feed")}>
            <ChartCandlestick />
            <span>
              {t("ប្រភពទិន្នន័យក្រាហ្វ", "Chart source")}
              <small>{source}</small>
            </span>
            <ChevronRight size={18} />
          </button>
          <button className="option" onClick={() => open("watch")}>
            <Star />
            <span>{t("កែបញ្ជីតាមដាន", "Edit watchlist")}</span>
            <ChevronRight size={18} />
          </button>
        </section>
        <section className="block">
          <a className="option" href="/account" onClick={profile}>
            {person ? <Avatar name={person.name} avatar={person.avatar} size={36} /> : <CircleUserRound />}
            <span>
              {person ? person.name : t("គណនីរបស់ខ្ញុំ", "My account")}
              <small>
                {person
                  ? [person.email, person.role === "ADMIN" ? t("តួនាទី៖ Admin", "Role: Admin") : t("តួនាទី៖ User", "Role: User"), t("កែព័ត៌មាន", "Edit profile")].filter(Boolean).join(" · ")
                  : t("ឈ្មោះ លេខសម្ងាត់ និងការចាកចេញ", "Name, password and sign-out")}
              </small>
            </span>
            <ChevronRight size={18} />
          </a>
          {person?.role === "ADMIN" && (
            <a className="option" href="/admin">
              <ShieldCheck />
              <span>{t("ផ្ទាំងគ្រប់គ្រង Admin", "Admin dashboard")}</span>
              <ChevronRight size={18} />
            </a>
          )}
          <a className="option" href="#accounts">
            <PlugZap />
            <span>
              {t("គណនី MT5", "MT5 accounts")}
              <small>{session ? session.account : t("មិនទាន់ភ្ជាប់", "Not connected")}</small>
            </span>
            <ChevronRight size={18} />
          </a>
          <button className="option" onClick={() => open("help")}>
            <CircleQuestionMark />
            <span>{t("របៀបប្រើប្រាស់", "Quick guide")}</span>
            <ChevronRight size={18} />
          </button>
          <a className="option" href="#credits">
            <Info />
            <span>{t("អំពី និងអាជ្ញាបណ្ណ", "About & Licenses")}</span>
            <ChevronRight size={18} />
          </a>
        </section>
        {person && (
          <form className="block" method="post" action="/account/logout">
            <button className="option">
              <LogOut />
              <span>{t("ចាកចេញ", "Sign out")}</span>
            </button>
          </form>
        )}
        <small>{t("រូបរាង ភាសា និងបញ្ជីតាមដាន ត្រូវបានរក្សាទុកក្នុង Browser នេះ។", "Appearance, language and watchlist are kept in this browser.")}</small>
      </div>
    </div>
  );
}
