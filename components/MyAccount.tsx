"use client";
// "My account": who is signed in, the profile, the website password, the linked MT5 accounts, the open sessions.
// Everything shown comes from the server for the signed-in person. The website password is only ever in its two fields: never in the state
// of the page, in storage or in a log. It has nothing to do with the investor password of MT5, which is asked for on the MT5 page only.
import { CalendarDays, CircleAlert, CircleCheck, ExternalLink, Eye, EyeOff, Laptop, Layers, LogIn, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { maskEmail } from "@/lib/avatars";
import type { Person } from "@/lib/data";
import { mt5Broker } from "@/lib/mt5Brokers";
import { accountTag, type AccountView } from "@/lib/status";
import { useAccounts } from "./Accounts";
import AvatarPicker from "./AvatarPicker";
import { BrokerLogo, TypeBadge } from "./BrokerParts";
import { Waiting } from "./Parts";
import { Spinner, type T } from "./ui";

type Mine = { workspace: string; person: Person; account: { verified: boolean; mail: boolean; sessions: number; google?: "only" | "also" } | null };
type Told = { good: boolean; text: string } | null;

const syncTime = (ms: number) => new Date(ms).toLocaleString("en-GB", { timeZone: "Asia/Phnom_Penh", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default function MyAccount({ t, person, setPerson, signIn }: { t: T; person: Person | null; setPerson: (p: Person) => void; signIn: () => void }) {
  const [mine, setMine] = useState<Mine | null>(null);
  const [state, setState] = useState<"" | "away" | "out">("");
  const alive = useRef(true);
  const show = (m: Mine) => {
    setMine(m);
    setPerson(m.person); // header, menu and Settings follow at once
  };
  const load = useCallback(async () => {
    const r = await fetch("/api/account", { cache: "no-store" }).catch(() => null);
    const j = r?.ok ? await r.json().catch(() => null) : null;
    if (!alive.current) return;
    setState(j ? "" : r?.status === 401 ? "out" : "away");
    if (j) show(j);
    else if (r?.status === 401) setMine(null);
  }, []);
  useEffect(() => {
    alive.current = true;
    load();
    // Coming back to this tab: a session may have ended or a picture changed on another device in the meantime.
    const back = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", back);
    return () => {
      alive.current = false;
      document.removeEventListener("visibilitychange", back);
    };
  }, [load]);
  const accounts = useAccounts(!!mine);

  /** One change of the account. The answer is the whole account again, or the reason why not. */
  async function change(body: object): Promise<string> {
    const r = await fetch("/api/account", { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json", "X-Angkor": "account" }, body: JSON.stringify({ ...body, workspace: mine!.workspace }) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    if (!r) return "network";
    if (!r.ok) return j?.error || "unknown";
    if (j?.person && alive.current) show(j);
    return "";
  }

  if (state && !mine)
    return (
      <Frame>
        <section className="ac-card ac-empty">
          <CircleAlert size={28} aria-hidden="true" />
          <h2>{state === "out" ? t("ការចូលគណនីបានផុតកំណត់", "Your sign-in has ended") : t("មិនអាចផ្ទុកគណនីបានទេ", "Your account could not be loaded")}</h2>
          <p>{state === "out" ? t("សូមចូលម្ដងទៀត ដើម្បីមើលគណនីរបស់អ្នក។", "Sign in again to see your account.") : t("គេហទំព័រមិនឆ្លើយតប។", "The website does not answer.")}</p>
          <button className="primary" onClick={state === "out" ? signIn : load}>
            {state === "out" && <LogIn size={18} aria-hidden="true" />}
            {state === "out" ? t("ចូលគណនី", "Sign in") : t("ព្យាយាមម្ដងទៀត", "Try again")}
          </button>
        </section>
      </Frame>
    );
  if (!mine)
    return (
      <Frame>
        <section className="ac-card ac-wait">
          <Waiting t={t} rows={2} />
        </section>
        <div className="ac-cols">
          {[5, 5].map((rows, i) => (
            <div key={i}>
              <section className="ac-card">
                <Waiting t={t} rows={rows} />
              </section>
              <section className="ac-card">
                <Waiting t={t} rows={3} />
              </section>
            </div>
          ))}
        </div>
      </Frame>
    );
  const me = person ?? mine.person;
  const { account } = mine;
  return (
    <Frame>
      <section className="ac-card ac-over" aria-label={t("សង្ខេបគណនី", "Account overview")}>
        <AvatarPicker t={t} person={me} workspace={mine.workspace} saved={(avatar) => show({ ...mine, person: { ...me, avatar } })} recheck={load} />
        <div className="ac-who">
          <h2>
            <span>{me.name}</span> <b className={"ac-role " + me.role.toLowerCase()}>{me.role}</b>
          </h2>
          {account && me.email ? (
            <div className="ac-mail">
              <span className="num">{maskEmail(me.email)}</span>
              <Verified t={t} account={account} resend={() => change({ do: "verify-mail" })} />
            </div>
          ) : (
            <p>{t("គណនីសាកល្បង ឬ Access code", "Test or access-code account")}</p>
          )}
        </div>
        {me.role === "ADMIN" && (
          <a className="outline ac-admin" href="/admin">
            <ExternalLink size={19} aria-hidden="true" />
            {t("ផ្ទាំងគ្រប់គ្រង Admin", "Admin dashboard")}
          </a>
        )}
      </section>
      <div className="ac-cols">
        <div>
          <Details t={t} person={me} editable={!!account} save={(name) => change({ do: "name", name })} />
          <Mt5 t={t} list={accounts.list} failed={accounts.failed} />
        </div>
        <div>
          {account?.google === "only" && <NoPassword t={t} mail={account.mail} />}
          {account && account.google !== "only" && (
            <Password
              t={t}
              google={!!account.google}
              email={me.email ?? ""}
              save={async (current, next) => {
                const problem = await change({ do: "password", current, next });
                if (!problem) accounts.load(); // the session of this browser is a new one
                return problem;
              }}
            />
          )}
          <Sessions t={t} sessions={account?.sessions ?? null} />
        </div>
      </div>
    </Frame>
  );
}

const Frame = ({ children }: { children: ReactNode }) => (
  <div className="scrollpage ac-scroll">
    <div className="inner">
      <div className="ac-page">{children}</div>
    </div>
  </div>
);

function Head({ icon, look, title, children }: { icon: ReactNode; look: string; title: string; children?: ReactNode }) {
  return (
    <header className="ac-head">
      <i className={look} aria-hidden="true">
        {icon}
      </i>
      <h2>{title}</h2>
      {children}
    </header>
  );
}

const Message = ({ told }: { told: Told }) =>
  told && (
    <p className={"ac-msg " + (told.good ? "good" : "bad")} role={told.good ? "status" : "alert"}>
      {told.good ? <CircleCheck size={18} aria-hidden="true" /> : <CircleAlert size={18} aria-hidden="true" />}
      <span>{told.text}</span>
    </p>
  );

function changeProblem(t: T, code: string) {
  const text: Record<string, string> = {
    "bad-name": t("សូមបញ្ចូលឈ្មោះ។", "Please enter a name."),
    "bad-password": t("លេខសម្ងាត់ថ្មីត្រូវមាន 10 ទៅ 128 តួ។", "The new password must have 10 to 128 characters."),
    "weak-password": t("លេខសម្ងាត់ថ្មីងាយទាយពេក។", "The new password is too easy to guess."),
    "wrong-password": t("លេខសម្ងាត់បច្ចុប្បន្នមិនត្រឹមត្រូវ។", "The current password is not correct."),
    "too-many": t("ព្យាយាមច្រើនដងពេក។ សូមរង់ចាំ 15 នាទី។", "Too many attempts. Please wait 15 minutes."),
    network: t("គេហទំព័រមិនឆ្លើយតប។ សូមពិនិត្យ Internet ហើយព្យាយាមម្ដងទៀត។", "The website does not answer. Check your connection and try again."),
    "sign-in required": t("ការចូលគណនីបានផុតកំណត់។ សូមចូលម្ដងទៀត។", "Your sign-in has ended. Please sign in again."),
    "other-account": t("គណនីផ្សេងបានចូលក្នុង Browser នេះ។ សូមផ្ទុកទំព័រឡើងវិញ។", "Another account has signed in in this browser. Please reload the page."),
  };
  return text[code] ?? t("មានបញ្ហា។ សូមព្យាយាមម្ដងទៀត។", "Something went wrong. Please try again.");
}

function Verified({ t, account, resend }: { t: T; account: NonNullable<Mine["account"]>; resend: () => Promise<string> }) {
  const [sent, setSent] = useState<"" | "busy" | "yes" | "no">("");
  if (account.verified)
    return (
      <em className="ac-verified">
        <CircleCheck size={17} aria-hidden="true" /> {t("បានផ្ទៀងផ្ទាត់អ៊ីមែល", "Email verified")}
      </em>
    );
  return (
    <>
      <em className="ac-verified not">
        <CircleAlert size={17} aria-hidden="true" /> {t("មិនទាន់ផ្ទៀងផ្ទាត់អ៊ីមែល", "Email not verified")}
      </em>
      {account.mail && (
        <button type="button" className="ac-link" disabled={!!sent && sent !== "no"} aria-busy={sent === "busy"} onClick={async () => (setSent("busy"), setSent((await resend()) ? "no" : "yes"))}>
          {sent === "busy" && <Spinner />}
          {sent === "yes" ? t("បានផ្ញើតំណ", "Link sent") : sent === "no" ? t("មិនបានផ្ញើ។ សាកពេលក្រោយ", "Not sent. Try again later") : t("ផ្ញើតំណផ្ទៀងផ្ទាត់", "Send verification link")}
        </button>
      )}
    </>
  );
}

function Details({ t, person, editable, save }: { t: T; person: Person; editable: boolean; save: (name: string) => Promise<string> }) {
  const [name, setName] = useState(person.name);
  const [busy, setBusy] = useState(false);
  const [told, setTold] = useState<Told>(null);
  const field = useRef<HTMLInputElement>(null);
  const before = useRef(person.name);
  // The stored name changed (saved here, or on another device): take it, unless something else is being typed.
  useEffect(() => {
    setName((n) => (n.trim() === before.current || n.trim() === person.name ? person.name : n));
    before.current = person.name;
  }, [person.name]);
  const empty = !name.trim();
  const same = name.trim() === person.name;
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy || same) return;
    if (empty) {
      setTold({ good: false, text: changeProblem(t, "bad-name") });
      return field.current?.focus();
    }
    setBusy(true);
    setTold(null);
    const problem = await save(name);
    setBusy(false);
    setTold(problem ? { good: false, text: changeProblem(t, problem) } : { good: true, text: t("បានរក្សាទុក។", "Changes saved.") });
  }
  return (
    <section className="ac-card">
      <Head icon={<UserRound />} look="blue" title={t("ព័ត៌មានប្រវត្តិរូប", "Profile details")} />
      <form className="ac-form" onSubmit={send} noValidate>
        <label>
          {t("ឈ្មោះ", "Name")}
          <input
            ref={field}
            name="name"
            autoComplete="name"
            maxLength={60}
            value={name}
            readOnly={!editable}
            aria-invalid={(empty && told?.good === false) || undefined}
            onChange={(e) => {
              setName(e.target.value);
              setTold(null);
            }}
          />
        </label>
        {editable ? (
          <>
            <label>
              {t("អ៊ីមែល", "Email")}
              <input type="email" value={person.email ?? ""} readOnly aria-describedby="ac-mailnote" />
            </label>
            <small id="ac-mailnote">{t("អ៊ីមែលប្រើសម្រាប់ចូលគណនី ហើយមិនអាចប្ដូរនៅទីនេះទេ។", "You sign in with this address. It cannot be changed here.")}</small>
          </>
        ) : (
          <small>{t("គណនីនេះគ្មានអ៊ីមែល ឬលេខសម្ងាត់ក្នុងគេហទំព័រទេ។", "This account has no email address or password on this website.")}</small>
        )}
        <Message told={told} />
        {editable && (
          <button className="primary" disabled={busy || same} aria-busy={busy}>
            {busy && <Spinner />}
            {busy ? t("កំពុងរក្សាទុក…", "Saving…") : t("រក្សាទុកការផ្លាស់ប្ដូរ", "Save changes")}
          </button>
        )}
      </form>
    </section>
  );
}

/** Made with Google: there is no password to change yet. A first one comes with the link of "Forgot password", so it needs the mailbox and not only this open browser. */
const NoPassword = ({ t, mail }: { t: T; mail: boolean }) => (
  <section className="ac-card">
    <Head icon={<ShieldCheck />} look="purple" title={t("លេខសម្ងាត់ និងសុវត្ថិភាព", "Password & security")} />
    <p>{t("អ្នកចូលដោយ Google។ គណនីនេះមិនទាន់មានលេខសម្ងាត់ទេ។", "You sign in with Google. This account has no password yet.")}</p>
    <small>
      {mail
        ? t("ចង់មានលេខសម្ងាត់ផង? ចាកចេញ រួចប្រើ «ភ្លេចលេខសម្ងាត់?» នៅទំព័រចូលគណនី។", "Want a password too? Sign out and use “Forgot password?” on the sign-in page.")
        : t("ចង់មានលេខសម្ងាត់ផង? សូមសុំតំណពីម្ចាស់គេហទំព័រ។", "Want a password too? Ask the owner of the website for a link.")}
    </small>
  </section>
);

function Password({ t, email, google, save }: { t: T; email: string; google: boolean; save: (current: string, next: string) => Promise<string> }) {
  const [busy, setBusy] = useState(false);
  const [told, setTold] = useState<Told>(null);
  const [wrong, setWrong] = useState<"" | "current" | "next">("");
  const current = useRef<HTMLInputElement>(null);
  const next = useRef<HTMLInputElement>(null);
  const refuse = (which: "current" | "next", text: string) => {
    setWrong(which);
    setTold({ good: false, text });
    (which === "current" ? current : next).current?.focus();
  };
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const [a, b] = [current.current!.value, next.current!.value];
    if (!a) return refuse("current", t("សូមបញ្ចូលលេខសម្ងាត់បច្ចុប្បន្ន។", "Enter your current password."));
    if (b.length < 10) return refuse("next", changeProblem(t, "bad-password"));
    setBusy(true);
    setWrong("");
    setTold(null);
    const problem = await save(a, b);
    setBusy(false);
    if (problem) return refuse(problem === "bad-password" || problem === "weak-password" ? "next" : "current", changeProblem(t, problem));
    for (const f of [current, next]) if (f.current) f.current.value = "";
    setTold({ good: true, text: t("បានប្ដូរលេខសម្ងាត់។ Browser ផ្សេងទៀតត្រូវចូលម្ដងទៀត។", "Password changed. Other browsers have to sign in again.") });
  }
  const clear = () => (setTold(null), setWrong(""));
  return (
    <section className="ac-card">
      <Head icon={<ShieldCheck />} look="purple" title={t("លេខសម្ងាត់ និងសុវត្ថិភាព", "Password & security")} />
      <form className="ac-form" onSubmit={send} noValidate>
        {/* Tells a password manager whose password this is. */}
        <input className="ac-hidden" type="text" name="username" autoComplete="username" value={email} readOnly tabIndex={-1} aria-hidden="true" />
        <Secret t={t} label={t("លេខសម្ងាត់បច្ចុប្បន្ន", "Current password")} name="current" auto="current-password" field={current} bad={wrong === "current"} busy={busy} change={clear} />
        <Secret t={t} label={t("លេខសម្ងាត់ថ្មី", "New password")} name="password" auto="new-password" field={next} bad={wrong === "next"} busy={busy} change={clear} note={t("យ៉ាងតិច 10 តួ", "At least 10 characters")} />
        <Message told={told} />
        <button className="primary" disabled={busy} aria-busy={busy}>
          {busy && <Spinner />}
          {busy ? t("កំពុងប្ដូរ…", "Changing…") : t("ប្ដូរលេខសម្ងាត់", "Change password")}
        </button>
      </form>
      <small>{t("នេះជាលេខសម្ងាត់គេហទំព័រ។ វាមិនប្ដូរលេខសម្ងាត់ MT5 ទេ។", "This is your website password. It does not change any MT5 password.")}</small>
      {google && <small>{t("Google ក៏បានភ្ជាប់ដែរ៖ អ្នកអាចចូលដោយមួយណាក៏បាន។", "Google is connected too: you can sign in with either one.")}</small>}
    </section>
  );
}

function Secret({ t, label, name, auto, field, bad, busy, note, change }: { t: T; label: string; name: string; auto: string; field: React.RefObject<HTMLInputElement | null>; bad: boolean; busy: boolean; note?: string; change: () => void }) {
  const [shown, setShown] = useState(false);
  const id = "ac-" + name;
  return (
    <div className="ac-secret">
      <label htmlFor={id}>{label}</label>
      <div>
        <input ref={field} id={id} name={name} data-secret="" type={shown ? "text" : "password"} autoComplete={auto} autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={128} readOnly={busy} aria-invalid={bad || undefined} aria-describedby={note ? id + "-note" : undefined} onChange={change} />
        <button type="button" className="ic" aria-pressed={shown} aria-controls={id} aria-label={(shown ? t("លាក់", "Hide") : t("បង្ហាញ", "Show")) + ": " + label} onClick={() => setShown(!shown)}>
          {shown ? <EyeOff /> : <Eye />}
        </button>
      </div>
      {note && <small id={id + "-note"}>{note}</small>}
    </div>
  );
}

function Mt5({ t, list, failed }: { t: T; list: AccountView[] | null; failed: boolean }) {
  const heads = ["Broker", t("គណនី", "Account"), t("ស្ថានភាព", "Status"), t("សមកាលកម្មចុងក្រោយ (UTC+7)", "Last sync (UTC+7)")];
  return (
    <section className="ac-card ac-mt5">
      <Head icon={<Layers />} look="blue" title={t("គណនី MT5", "MT5 accounts")}>
        <a className="outline" href="#accounts">
          {t("គ្រប់គ្រងគណនី MT5", "Manage MT5 accounts")}
        </a>
      </Head>
      {!list && !failed && <Waiting t={t} rows={2} />}
      {failed && <Message told={{ good: false, text: t("មិនអាចទទួលស្ថានភាពគណនី MT5 បានទេនៅពេលនេះ។", "The status of your MT5 accounts cannot be read at the moment.") }} />}
      {list?.length === 0 && (
        <p className="ac-none">
          {t("មិនទាន់មានគណនី MT5 ទេ។", "No MT5 account yet.")} <a href="#accounts">{t("ភ្ជាប់គណនី MT5", "Connect an MT5 account")}</a>
        </p>
      )}
      {!!list?.length && (
        <table className="ac-table" role="table">
          <thead role="rowgroup">
            <tr role="row">
              {heads.map((h) => (
                <th key={h} role="columnheader" scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {list.map((a) => {
              const s = accountTag(a, failed);
              return (
                <tr key={a.id} role="row" data-account={a.id}>
                  <td role="cell">
                    <div className="ac-broker">
                      <BrokerLogo name={a.broker} />
                      <div>
                        <b>{mt5Broker(a.broker).name}</b> <TypeBadge real={a.real} /> {a.simulated && <b className="ac-sim">SIMULATED</b>}
                        <small>{a.server}</small>
                      </div>
                    </div>
                  </td>
                  <td role="cell" className="num" data-head={heads[1]}>
                    {a.account} · {a.currency}
                  </td>
                  <td role="cell" data-head={heads[2]}>
                    <em className="ac-tag" data-tag={s.look}>
                      {s.look === "busy" && <Spinner />}
                      {t(s.km, s.en)}
                    </em>
                  </td>
                  <td role="cell" className="num" data-head={heads[3]}>
                    {a.lastSync ? syncTime(a.lastSync) : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <a className="ac-more" href="#calendar">
        <CalendarDays size={20} aria-hidden="true" />
        {t("មើលប្រតិទិន P&L", "View P&L calendar")}
      </a>
    </section>
  );
}

/** Plain forms, as before: the server ends the session and shows the start page. */
function Sessions({ t, sessions }: { t: T; sessions: number | null }) {
  const [going, setGoing] = useState("");
  const out = (to: string, look: string, text: string) => (
    <form method="post" action={to} onSubmit={(e) => (going ? e.preventDefault() : setGoing(to))}>
      <button className={look} disabled={!!going} aria-busy={going === to}>
        {going === to ? <Spinner /> : <LogOut size={17} aria-hidden="true" />}
        {text}
      </button>
    </form>
  );
  return (
    <section className="ac-card">
      <Head icon={<Laptop />} look="blue" title={t("ការចូលប្រើ", "Sessions")} />
      <p>
        {sessions === null
          ? t("អ្នកកំពុងចូលក្នុង Browser នេះ។", "You are signed in in this browser.")
          : t(`កំពុងចូលនៅលើ Browser ${sessions}។`, sessions === 1 ? "Signed in on 1 browser." : `Signed in on ${sessions} browsers.`)}
      </p>
      <div className="ac-outs">
        {out("/account/logout", "outline ac-out", t("ចាកចេញ", "Sign out"))}
        {sessions !== null && sessions > 1 && out("/account/logout-all", "ac-link", t("ចាកចេញគ្រប់កន្លែង", "Sign out everywhere"))}
      </div>
      <small>{t("ការចាកចេញមិនបញ្ចប់វគ្គ MT5 របស់អ្នកទេ។", "Signing out does not end your MT5 session.")}</small>
    </section>
  );
}
