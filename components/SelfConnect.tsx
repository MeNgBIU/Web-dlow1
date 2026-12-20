"use client";
import { LoaderCircle, Search, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { mt5Post as post, sessionOf, type Session } from "@/lib/data";
import type { AccountView } from "@/lib/status";
import { MT5_BROKERS, mt5Broker, pickServers, type AccountType, type ServerRecord } from "@/lib/mt5Brokers";
import { BrokerLogo, Picker, TypeBadge } from "./BrokerParts";
import type { T } from "./ui";

type Config = { enabled: boolean; ready: boolean; reason: string | null; simulated: boolean; realOpen: boolean; servers: ServerRecord[]; signedIn: boolean; connection: { provider: string; live: boolean } | null };

/** Encrypt the password in this browser for one sign-in. Only the connector on the owner's VPS can open it. */
async function seal(publicKey: string, lease: string, password: string) {
  const der = Uint8Array.from(atob(publicKey), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("spki", der, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
  const box = await crypto.subtle.encrypt({ name: "RSA-OAEP" }, key, new TextEncoder().encode(JSON.stringify({ lease, password })));
  return btoa(String.fromCharCode(...new Uint8Array(box)));
}

export function selfProblem(t: T, code: string | null | undefined) {
  const known: Record<string, string> = {
    disabled: t("ម្ចាស់គេហទំព័រមិនទាន់បើកសេវា MT5 តាមអនឡាញនៅឡើយទេ។", "The site owner has not turned on online MT5 yet."),
    misconfigured: t("ការកំណត់សេវា MT5 មិនទាន់រួចរាល់ទេ។ សូមទាក់ទងម្ចាស់។", "Online MT5 is not fully set up. Please contact the owner."),
    "worker-offline": t("ម៉ាស៊ីន MT5 របស់គេហទំព័រមិនឆ្លើយតបនៅពេលនេះ។ ទិន្នន័យចាស់នៅដដែល។ សូមព្យាយាមម្ដងទៀតពេលក្រោយ។", "The site's MT5 server is not answering right now. Earlier data is kept. Please try again later."),
    "simulated-refused": t("ម៉ាស៊ីន MT5 កំពុងដំណើរការក្នុងរបៀបសាកល្បង ដូច្នេះមិនអាចភ្ជាប់បានទេ។", "The MT5 server is in simulation mode, so accounts cannot be connected."),
    "https-required": t("ត្រូវបើកគេហទំព័រតាមអាសយដ្ឋាន HTTPS ផ្លូវការ ដើម្បីភ្ជាប់គណនី។", "Open the site at its official HTTPS address to connect an account."),
    "sign-in-not-ready": t("ការចូលគណនីសមាជិកពិតប្រាកដមិនទាន់បើកទេ ដូច្នេះមិនទាន់ទទួលគណនី MT5 ពិតឡើយ។", "Real member sign-in is not turned on yet, so real MT5 accounts are not accepted."),
    "bad-login": t("លេខ MT5 Login ត្រូវមានតែលេខ 4–12 ខ្ទង់។", "The MT5 login must be 4–12 digits."),
    "unsupported-server": t("Server នេះមិនទាន់ត្រូវបានផ្ទៀងផ្ទាត់ ឬមិនត្រូវបានអនុញ្ញាតសម្រាប់គណនីអ្នក។", "This server is not verified yet or is not open to you."),
    "real-locked": t("ការភ្ជាប់គណនីពិត (Real) មិនទាន់បើកទេ។ ត្រូវបញ្ចប់ការសាកល្បងជាមួយគណនី Demo ហើយម្ចាស់ត្រូវអនុម័តជាមុនសិន។", "Connecting real accounts is not open yet. Demo testing has to finish and the owner has to approve it first."),
    "not-approved": t("គណនីនេះមិនទាន់ត្រូវបានម្ចាស់អនុញ្ញាតសម្រាប់ការសាកល្បងទេ។", "The owner has not approved this account for the pilot."),
    "too-many-attempts": t("ព្យាយាមច្រើនដងពេក។ សូមរង់ចាំបន្តិចសិន។", "Too many attempts. Please wait before trying again."),
    "all-busy": t("កន្លែង MT5 ទាំងអស់កំពុងប្រើ។ សូមព្យាយាមម្ដងទៀតក្នុងពេលបន្តិច។", "All MT5 slots are in use. Please try again in a little while."),
    switching: t("កំពុងរៀបចំកន្លែង MT5។ សូមព្យាយាមម្ដងទៀតក្នុងមួយភ្លែត។", "An MT5 slot is being prepared. Please try again in a moment."),
    reclaimed: t("វគ្គ MT5 ត្រូវបានប្រគល់ឱ្យសមាជិកផ្សេង ព្រោះមិនបានប្រើយូរ។ ប្រវត្តិនៅដដែល។ សូមភ្ជាប់ម្ដងទៀត។", "The MT5 slot was given to another member because it was idle. Your history is kept. Please reconnect."),
    replaced: t("វគ្គ MT5 នេះត្រូវបានជំនួសដោយគណនីផ្សេងរបស់អ្នក។ ប្រវត្តិនៅដដែល។", "Another account of yours took over this MT5 session. The history is kept."),
    disconnected: t("អ្នកបានផ្ដាច់គណនីនេះ។ ប្រវត្តិនៅដដែល។", "You disconnected this account. Its history is kept."),
    cancelled: t("បានបោះបង់។", "Cancelled."),
    "ended-by-admin": t("ម្ចាស់គេហទំព័របានបញ្ចប់វគ្គ MT5 នេះ។ ប្រវត្តិនៅដដែល។", "The site owner ended this MT5 session. The history is kept."),
    "email-unverified": t("សូមផ្ទៀងផ្ទាត់អ៊ីមែលរបស់អ្នកជាមុនសិន ក្នុងទំព័រគណនី។", "Confirm your email address first, on your account page."),
    "too-many-accounts": t("អ្នកបានភ្ជាប់គណនី MT5 ដល់ចំនួនកំណត់ (10)។ សូមលុបមួយសិន។", "You have reached the limit of 10 MT5 accounts. Delete one first."),
    "already-connected": t("មានគណនីភ្ជាប់តាមវិធីផ្សេងរួចហើយ។ សូមផ្ដាច់វាជាមុនសិន។", "An account is already connected another way. Disconnect it first."),
    "reservation-expired": t("ហួសពេលកំណត់។ សូមបំពេញម្ដងទៀត។", "That took too long. Please fill in the form again."),
    "bad-credentials": t("Broker បដិសេធការចូល។ សូមពិនិត្យ Server, Login និង Investor Password។", "The broker refused the sign-in. Check the server, login and investor password."),
    "not-read-only": t("លេខសម្ងាត់នេះអាចជួញដូរបាន ដូច្នេះត្រូវបានបដិសេធ។ សូមប្រើតែ Investor Password។", "That password allows trading, so it was refused. Use only the investor password."),
    "readonly-unproven": t("មិនអាចបញ្ជាក់បានថាជាការចូលអានតែប៉ុណ្ណោះ ដូច្នេះត្រូវបានបញ្ឈប់។", "Read-only access could not be confirmed, so the connection was stopped."),
    "not-demo": t("Server នេះទទួលតែគណនី Demo ប៉ុណ្ណោះ។", "This server is for demo accounts only."),
    "not-real": t("គណនីនេះមិនមែនជាគណនី Real ទេ។ សូមជ្រើស Server ឱ្យត្រូវ។", "This is not a real account. Choose the matching server."),
    "identity-mismatch": t("គណនីដែលបើកបានមិនត្រូវនឹងអ្វីដែលបានស្នើ ដូច្នេះត្រូវបានបញ្ឈប់។", "The opened account was not the one requested, so the connection was stopped."),
    "session-expired": t("វគ្គ MT5 បានផុតកំណត់។ សូមភ្ជាប់ម្ដងទៀតដើម្បីទទួលទិន្នន័យថ្មី។", "The MT5 session has ended. Reconnect to get new data."),
    "not-connected": t("MT5 បានដាច់ពី Broker។ សូមភ្ជាប់ម្ដងទៀត។", "MT5 lost its broker connection. Please reconnect."),
    "history-unavailable": t("Broker មិនបានផ្ដល់ប្រវត្តិប្រតិបត្តិការនៅពេលនេះទេ។", "The broker did not return account history this time."),
    "history-incomplete": t("ប្រវត្តិមិនទាន់ទាញយកពេញលេញទេ។", "The history has not finished loading."),
    timeout: t("MT5 ឆ្លើយតបយឺតពេក។ សូមព្យាយាមម្ដងទៀត។", "MT5 took too long to answer. Please try again."),
  };
  return known[code || ""] || t("មិនអាចភ្ជាប់បានទេ។ សូមព្យាយាមម្ដងទៀត។", "Unable to connect. Please try again.");
}

/** Self-hosted flow: broker, server, login and investor password. Nothing to install on the member's device. */
export default function SelfConnect({ t, set, others, again }: { t: T; set: (s: Session | null) => void; others: React.ReactNode; again?: AccountView }) {
  const [cfg, setCfg] = useState<Config | null>(null);
  const [type, setType] = useState<AccountType>(again?.real ? "real" : "demo");
  const [broker, setBroker] = useState(again ? mt5Broker(again.broker).id : ""); // broker id, "" = all
  const [query, setQuery] = useState("");
  const [server, setServer] = useState("");
  const [step, setStep] = useState("");
  const [error, setError] = useState("");
  const secret = useRef<HTMLInputElement>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    let timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      const j = await fetch("/api/mt5/config", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
      if (!alive.current) return;
      if (j) setCfg(j);
      if (j && again) setServer((s) => s || (j as Config).servers.find((x) => x.server === again.server && x.type === (again.real ? "real" : "demo"))?.key || "");
      timer = setTimeout(load, 1e4);
    };
    load();
    return () => {
      alive.current = false;
      clearTimeout(timer);
    };
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const login = String(new FormData(e.currentTarget).get("login")).trim();
    if (step || !server) return;
    setError("");
    setStep(t("កំពុងរកកន្លែង MT5…", "Reserving an MT5 slot…"));
    try {
      // A slot is reserved first. The password leaves this field only after that, and only encrypted.
      let r = await post("reserve", { server, login });
      let slot = await r.json();
      // The slot of a finished session is emptied first. That takes a few seconds.
      for (const end = Date.now() + 9e4; slot.error === "switching" && Date.now() < end && alive.current; ) {
        setStep(t("កំពុងរៀបចំកន្លែង MT5…", "Preparing an MT5 slot…"));
        await new Promise((res) => setTimeout(res, 2000));
        r = await post("reserve", { server, login });
        slot = await r.json();
      }
      if (!r.ok) throw Error(slot.error);
      const sealed = await seal(slot.publicKey, slot.lease, secret.current!.value);
      secret.current!.value = "";
      setStep(t("កំពុងចូល និងពិនិត្យថាអានតែប៉ុណ្ណោះ… អាចប្រើពេលដល់ ២ នាទី", "Signing in and checking read-only access… this can take up to 2 minutes"));
      const c = await post("connect", { lease: slot.lease, sealed });
      if (!c.ok) throw Error((await c.json()).error);
      for (const end = Date.now() + 24e4; Date.now() < end && alive.current; ) {
        await new Promise((res) => setTimeout(res, 1500));
        const a = await fetch("/api/mt5/attempt?id=" + slot.lease, { cache: "no-store" }).catch(() => null);
        if (!a) continue; // a phone can lose its network for a moment; the sign-in continues on the server
        const j = await a.json();
        if (!a.ok || j.state === "failed") throw Error(j.error);
        if (j.state === "live" && j.connection) {
          location.hash = "calendar";
          return set(sessionOf(j.connection));
        }
      }
      throw Error("timeout");
    } catch (x) {
      if (alive.current) setError(selfProblem(t, (x as Error).message));
    } finally {
      if (secret.current) secret.current.value = "";
      if (alive.current) setStep("");
    }
  }

  if (!cfg) return <p className="muted">…</p>;
  if (!cfg.ready)
    return (
      <>
        <p className="hint">
          <ShieldCheck size={19} />
          {selfProblem(t, cfg.reason)}
        </p>
        {others}
      </>
    );
  if (!cfg.signedIn)
    return (
      <>
        <p>{t("សូមចូលគណនីគេហទំព័រជាមុនសិន ដើម្បីភ្ជាប់ MT5។", "Sign in to the website first to connect MT5.")}</p>
        <a className="primary" href="/signin-with-chatgpt?return_to=%2F%23calendar">
          {t("ចូលគណនី", "Sign in")}
        </a>
      </>
    );
  const list = pickServers(cfg.servers, type, broker, query);
  const chosen = cfg.servers.find((s) => s.key === server && s.type === type);
  const locked = type === "real" && !cfg.realOpen;
  const real = type === "real";
  // Every known broker is listed, with how many servers it really has here for this account type.
  const brokers = [...MT5_BROKERS, ...cfg.servers.filter((s) => s.verified).map((s) => mt5Broker(s.broker))].filter((b, i, all) => all.findIndex((x) => x.id === b.id) === i);
  const choices = [
    { value: "", text: t("Broker ទាំងអស់", "All brokers"), label: <span className="pickertext">{t("Broker ទាំងអស់", "All brokers")}</span> },
    ...brokers.map((b) => {
      const n = pickServers(cfg.servers, type, b.id).length;
      return {
        value: b.id,
        text: b.name,
        label: (
          <>
            <BrokerLogo name={b.name} />
            <span className="pickertext">
              {b.name}
              <small>{n ? n + " server" + (n > 1 ? t("", "s") : "") : t("មិនទាន់មាន Server ផ្ទៀងផ្ទាត់", "No verified server yet")}</small>
            </span>
          </>
        ),
      };
    }),
  ];
  return (
    <form className="cloudflow" onSubmit={submit} autoComplete="off">
      {cfg.simulated && <p className="warning flat">{t("SIMULATED — គណនី និងទិន្នន័យសាកល្បង មិនមែន Broker ពិតទេ។", "SIMULATED — test accounts and test data, not a real broker.")}</p>}
      <div className="field">
        {t("ប្រភេទគណនី", "Account type")}
        <div className="mode types" role="radiogroup" aria-label={t("ប្រភេទគណនី", "Account type")}>
          {(["real", "demo"] as const).map((v) => (
            <button
              type="button"
              role="radio"
              key={v}
              aria-checked={type === v}
              className={type === v ? "chosen" : ""}
              disabled={!!step}
              onClick={() => {
                setType(v);
                setServer("");
                setError("");
              }}
            >
              {v === "real" ? t("គណនីពិត", "Real Account") : t("គណនីសាកល្បង", "Demo Account")} <TypeBadge real={v === "real"} />
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        Broker
        <Picker
          t={t}
          label="Broker"
          value={broker}
          choices={choices}
          search={t("ស្វែងរក Broker", "Search brokers")}
          change={(v) => {
            setBroker(v);
            setServer("");
          }}
        />
      </div>
      <div className="field">
        Trading Server
        <div className="finder">
          <Search size={17} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("ស្វែងរក Broker ឬ Server", "Search broker or server")} aria-label={t("ស្វែងរក Server", "Search servers")} />
        </div>
        <div className="serverlist" role="listbox" aria-label="Trading Server">
          {list.map((s) => (
            <button type="button" key={s.key} role="option" aria-selected={s.key === server} className={s.key === server ? "chosen" : ""} disabled={!!step} onClick={() => setServer(s.key)}>
              <BrokerLogo name={s.broker} />
              <span>
                <small>
                  {s.broker} <TypeBadge real={s.type === "real"} />
                </small>
                {s.server}
              </span>
              <em>{locked ? t("មិនទាន់បើក", "Locked") : !s.free ? t("កំពុងប្រើ", "In use") : s.support === "confirmed" ? t("ធ្លាប់ភ្ជាប់បាន", "Confirmed") : t("មិនទាន់សាក", "Not tested yet")}</em>
            </button>
          ))}
          {!list.length && (
            <p className="muted">
              {query.trim()
                ? t("រកមិនឃើញ Server", "No matching server")
                : real
                  ? t("មិនមាន Server Real សម្រាប់គណនីអ្នកទេ។", "No real server is open to you.")
                  : t("Broker នេះមិនទាន់មាន Server ផ្ទៀងផ្ទាត់ទេ។", "This broker has no verified server yet.")}
            </p>
          )}
        </div>
      </div>
      {locked ? (
        <p className="warning flat">{selfProblem(t, "real-locked")}</p>
      ) : (
        <>
          {chosen?.type === "real" && (
            <p className="warning flat">{t("REAL — នេះជាគណនីលុយពិត។ ប្រើតែ Investor Password។ Master Password អាចជួញដូរបាន។", "REAL — this is a real-money account. Use only the investor password. A master password can trade.")}</p>
          )}
          <label className="field">
            MT5 Login
            <input name="login" required inputMode="numeric" pattern="\d{4,12}" maxLength={12} autoComplete="off" placeholder={again ? t("លេខគណនី", "Account number") + " " + again.account : t("លេខគណនី MT5", "MT5 account number")} />
          </label>
          <label className="field">
            Investor Password (read-only)
            <input ref={secret} required type="password" maxLength={64} autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} data-1p-ignore data-lpignore="true" />
          </label>
          <p className="hint">
            <ShieldCheck size={19} />
            <span>
              {t(
                "ប្រើតែ Investor Password ប៉ុណ្ណោះ។ កុំបញ្ចូល Master, Trading, Client Portal ឬលេខសម្ងាត់ដកប្រាក់។ លេខនេះត្រូវបានអ៊ិនគ្រីបក្នុង Browser នេះ ផ្ញើទៅ MT5 លើម៉ាស៊ីនរបស់ម្ចាស់គេហទំព័រ ដើម្បីចូលអានប្រវត្តិម្ដងប៉ុណ្ណោះ ហើយមិនត្រូវបានរក្សាទុកទេ។ បន្ទាប់មក វគ្គនេះធ្វើបច្ចុប្បន្នភាពប្រវត្តិដោយស្វ័យប្រវត្តិរហូតដល់ 8 ម៉ោង ឬរហូតដល់អ្នកចុច «ផ្ដាច់»។",
                "Use only the investor password. Never enter a master, trading, client portal or withdrawal password. It is encrypted in this browser, sent to MT5 on the site owner's server for this one sign-in to read your history, and is not stored. The session then updates your history by itself for up to 8 hours, or until you press Disconnect.",
              )}
            </span>
          </p>
          {step && (
            <small role="status">
              <LoaderCircle size={14} className="spin" /> {step}
            </small>
          )}
          {error && (
            <small className="neg" role="alert">
              {error}
            </small>
          )}
          <button className="primary" disabled={!!step || !chosen?.free}>
            {step ? "…" : t("ភ្ជាប់ និងធ្វើសមកាលកម្ម", "Connect & Sync")}
          </button>
          {step && (
            <button type="button" className="outline" onClick={() => post("cancel", {})}>
              {t("បោះបង់", "Cancel")}
            </button>
          )}
        </>
      )}
    </form>
  );
}
