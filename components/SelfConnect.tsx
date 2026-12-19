"use client";
import { LoaderCircle, Search, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Session } from "@/lib/data";
import type { T } from "./ui";

type Server = { key: string; broker: string; server: string; type: string; verified: boolean; free: boolean };
type Config = { enabled: boolean; ready: boolean; reason: string | null; simulated: boolean; servers: Server[]; signedIn: boolean; connection: { provider: string; live: boolean } | null };

const post = (action: string, body: unknown) =>
  fetch("/api/mt5/" + action, { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json", "X-Angkor": "mt5-connect" }, body: JSON.stringify(body) });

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
    "unsupported-server": t("Server នេះមិនទាន់ត្រូវបានផ្ទៀងផ្ទាត់ ឬមិនមែន Demo។", "This server is not verified yet or is not a demo server."),
    "not-approved": t("គណនីនេះមិនទាន់ត្រូវបានម្ចាស់អនុញ្ញាតសម្រាប់ការសាកល្បងទេ។", "The owner has not approved this account for the pilot."),
    "too-many-attempts": t("ព្យាយាមច្រើនដងពេក។ សូមរង់ចាំបន្តិចសិន។", "Too many attempts. Please wait before trying again."),
    "all-busy": t("កន្លែង MT5 ទាំងអស់កំពុងប្រើ។ សូមព្យាយាមម្ដងទៀតក្នុងពេលបន្តិច។", "All MT5 slots are in use. Please try again in a little while."),
    "already-connected": t("មានគណនីភ្ជាប់តាមវិធីផ្សេងរួចហើយ។ សូមផ្ដាច់វាជាមុនសិន។", "An account is already connected another way. Disconnect it first."),
    "reservation-expired": t("ហួសពេលកំណត់។ សូមបំពេញម្ដងទៀត។", "That took too long. Please fill in the form again."),
    "bad-credentials": t("Broker បដិសេធការចូល។ សូមពិនិត្យ Server, Login និង Investor Password។", "The broker refused the sign-in. Check the server, login and investor password."),
    "not-read-only": t("លេខសម្ងាត់នេះអាចជួញដូរបាន ដូច្នេះត្រូវបានបដិសេធ។ សូមប្រើតែ Investor Password។", "That password allows trading, so it was refused. Use only the investor password."),
    "readonly-unproven": t("មិនអាចបញ្ជាក់បានថាជាការចូលអានតែប៉ុណ្ណោះ ដូច្នេះត្រូវបានបញ្ឈប់។", "Read-only access could not be confirmed, so the connection was stopped."),
    "not-demo": t("ការសាកល្បងនេះទទួលតែគណនី Demo ប៉ុណ្ណោះ។", "This pilot accepts demo accounts only."),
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
export default function SelfConnect({ t, set, others }: { t: T; set: (s: Session | null) => void; others: React.ReactNode }) {
  const [cfg, setCfg] = useState<Config | null>(null);
  const [broker, setBroker] = useState("");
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
      const r = await post("reserve", { server, login });
      const slot = await r.json();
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
          const k = j.connection;
          location.hash = "calendar";
          return set({ kind: "cloud", token: "", account: k.account, currency: k.currency, broker: k.broker, server: k.server, provider: k.provider, simulated: k.simulated });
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
  const q = query.trim().toLowerCase();
  const list = cfg.servers.filter((s) => (!broker || s.broker === broker) && (s.broker + " " + s.server).toLowerCase().includes(q));
  const chosen = cfg.servers.find((s) => s.key === server);
  return (
    <form className="cloudflow" onSubmit={submit} autoComplete="off">
      {cfg.simulated && <p className="warning flat">{t("SIMULATED — គណនី និងទិន្នន័យសាកល្បង មិនមែន Broker ពិតទេ។", "SIMULATED — test accounts and test data, not a real broker.")}</p>}
      <label className="field">
        Broker
        <select
          value={broker}
          onChange={(e) => {
            setBroker(e.target.value);
            setServer("");
          }}
        >
          <option value="">{t("Broker ទាំងអស់", "All brokers")}</option>
          {[...new Set(cfg.servers.map((s) => s.broker))].map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
      </label>
      <div className="field">
        Trading Server
        <div className="finder">
          <Search size={17} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("ស្វែងរក Broker ឬ Server", "Search broker or server")} aria-label={t("ស្វែងរក Server", "Search servers")} />
        </div>
        <div className="serverlist" role="listbox" aria-label="Trading Server">
          {list.map((s) => (
            <button type="button" key={s.key} role="option" aria-selected={s.key === server} disabled={!s.verified} className={s.key === server ? "chosen" : ""} onClick={() => setServer(s.key)}>
              <span>
                <small>{s.broker}</small>
                <br />
                {s.server}
              </span>
              <em>{!s.verified ? t("មិនទាន់ផ្ទៀងផ្ទាត់", "Not verified") : !s.free ? t("កំពុងប្រើ", "In use") : "Demo"}</em>
            </button>
          ))}
          {!list.length && <p className="muted">{t("រកមិនឃើញ Server", "No matching server")}</p>}
        </div>
      </div>
      <label className="field">
        MT5 Login
        <input name="login" required inputMode="numeric" pattern="\d{4,12}" maxLength={12} autoComplete="off" placeholder={t("លេខគណនី MT5", "MT5 account number")} />
      </label>
      <label className="field">
        Investor Password (read-only)
        <input ref={secret} required type="password" maxLength={64} autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} data-1p-ignore data-lpignore="true" />
      </label>
      <p className="hint">
        <ShieldCheck size={19} />
        <span>
          {t(
            "ប្រើតែ Investor Password ប៉ុណ្ណោះ។ កុំបញ្ចូល Master, Trading, Client Portal ឬលេខសម្ងាត់ដកប្រាក់។ លេខនេះត្រូវបានអ៊ិនគ្រីបក្នុង Browser នេះ ផ្ញើទៅ MT5 លើម៉ាស៊ីនរបស់ម្ចាស់គេហទំព័រ ដើម្បីចូលអានប្រវត្តិម្ដងប៉ុណ្ណោះ ហើយមិនត្រូវបានរក្សាទុកទេ។",
            "Use only the investor password. Never enter a master, trading, client portal or withdrawal password. It is encrypted in this browser, sent to MT5 on the site owner's server for this one sign-in to read your history, and is not stored.",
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
    </form>
  );
}
