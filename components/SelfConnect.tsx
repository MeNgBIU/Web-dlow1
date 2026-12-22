"use client";
import { CircleAlert, Eye, EyeOff, Info, LogIn, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { mt5Post as post, sessionOf, type Session } from "@/lib/data";
import type { AccountView } from "@/lib/status";
import { loginOf, loginOk, pickServers, serverState, type AccountType, type ServerRecord } from "@/lib/mt5Brokers";
import { Picker, TypeBadge } from "./BrokerParts";
import { FindPassword, HowItWorks, Unfold } from "./ConnectParts";
import { Waiting } from "./Parts";
import { Spinner, type T } from "./ui";

type Config = { enabled: boolean; ready: boolean; reason: string | null; simulated: boolean; realOpen: boolean; pilot: boolean; address: string; servers: ServerRecord[]; signedIn: boolean; connection: { provider: string; live: boolean } | null };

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
    "broker-unsupported": t("គេហទំព័រនេះទទួលតែគណនី Lirunex ប៉ុណ្ណោះ។ គណនីរបស់ Broker ផ្សេងឈប់ធ្វើបច្ចុប្បន្នភាព តែប្រវត្តិចាស់នៅដដែល។", "This website takes Lirunex accounts only. Accounts of other brokers are no longer updated; their stored history is kept."),
    "real-locked": t("ការភ្ជាប់គណនីពិត (Real) មិនទាន់បើកទេ។ ត្រូវបញ្ចប់ការសាកល្បងជាមួយគណនី Demo ហើយម្ចាស់ត្រូវអនុម័តជាមុនសិន។", "Connecting real accounts is not open yet. Demo testing has to finish and the owner has to approve it first."),
    "not-approved": t("គេហទំព័រកំពុងសាកល្បង។ សូមស្នើ Admin ឱ្យបន្ថែមគណនី MT5 នេះជាមុនសិន រួចព្យាយាមម្ដងទៀត។", "The website is in its test phase. Ask the administrator to add this MT5 account first, then try again."),
    "too-many-attempts": t("ព្យាយាមច្រើនដងពេក។ សូមរង់ចាំបន្តិចសិន។", "Too many attempts. Please wait before trying again."),
    "all-busy": t("កន្លែង MT5 ទាំងអស់កំពុងប្រើ។ សូមព្យាយាមម្ដងទៀតក្នុងពេលបន្តិច។", "All MT5 connections are in use. Please try again in a little while."),
    switching: t("កំពុងរៀបចំកន្លែង MT5។ សូមព្យាយាមម្ដងទៀតក្នុងមួយភ្លែត។", "MT5 is being prepared. Please try again in a moment."),
    reclaimed: t("វគ្គ MT5 ត្រូវបានប្រគល់ឱ្យសមាជិកផ្សេង ព្រោះមិនបានប្រើយូរ។ ប្រវត្តិនៅដដែល។ សូមភ្ជាប់ម្ដងទៀត។", "This MT5 session was idle, so another member got its place. Your history is kept. Please reconnect."),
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
    network: t("មិនអាចទៅដល់គេហទំព័របានទេ។ សូមពិនិត្យអ៊ីនធឺណិតរបស់អ្នក រួចព្យាយាមម្ដងទៀត។", "The website cannot be reached. Check your internet connection and try again."),
    "sign-in required": t("ការចូលគណនីគេហទំព័ររបស់អ្នកបានផុតកំណត់។ សូមចូលម្ដងទៀត។", "Your sign-in to the website has ended. Please sign in again."),
    "terminal-unavailable": t("កម្មវិធី MT5 លើម៉ាស៊ីនរបស់គេហទំព័រមិនឆ្លើយតប។ សូមព្យាយាមម្ដងទៀតក្នុងពេលបន្តិច។", "MT5 on the site's server did not answer. Please try again in a little while."),
    "worker-error": t("ម៉ាស៊ីន MT5 របស់គេហទំព័រមានបញ្ហា។ សូមព្យាយាមម្ដងទៀតក្នុងពេលបន្តិច។", "The site's MT5 server had a problem. Please try again in a little while."),
  };
  return known[code || ""] || t("មិនអាចភ្ជាប់បានទេ។ សូមព្យាយាមម្ដងទៀត។", "Unable to connect. Please try again.");
}

type Step = "" | "checking" | "waiting" | "connecting" | "live";
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
/** An answer of the website, or the code "network" when none came. */
const answer = async (r: Promise<Response>) => {
  const got = await r.catch(() => {
    throw Error("network");
  });
  return { ok: got.ok, body: await got.json().catch(() => ({})) };
};

/**
 * Self-hosted flow for Lirunex accounts: type, server, login and investor password. Nothing to install on the member's device.
 * A guest sees the form, but can type nothing before signing in to the website. `live` takes over when the account is connected
 * (the MT5 accounts page shows the result there); without it, the P&L calendar opens.
 */
export default function SelfConnect({ t, set, again, signIn, live }: { t: T; set: (s: Session | null, keepOpen?: boolean) => void; again?: AccountView; signIn?: () => void; live?: (s: Session) => void }) {
  const [cfg, setCfg] = useState<Config | null>(null);
  const [silent, setSilent] = useState(false); // the website itself does not answer
  const [type, setType] = useState<AccountType>(again?.real ? "real" : "demo");
  const [server, setServer] = useState("");
  const [step, setStep] = useState<Step>("");
  const [error, setError] = useState(""); // a code of the server
  const [wrong, setWrong] = useState<{ server?: string; login?: string; password?: string }>({});
  const [shown, setShown] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const secret = useRef<HTMLInputElement>(null); // the password is only ever in this field, never in the state of the page
  const alive = useRef(true);
  const working = useRef(false); // two presses can come before the button is drawn as switched off
  const stopped = useRef(false);

  useEffect(() => {
    alive.current = true;
    let timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      const j = await fetch("/api/mt5/config", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
      if (!alive.current) return;
      setSilent(!j);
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

  const list = cfg ? pickServers(cfg.servers, type) : [];
  const chosen = list.find((s) => s.key === server) ?? (list.length === 1 && !again ? list[0] : undefined);
  const real = type === "real";
  const member = !!cfg?.signedIn;
  const locked = !!cfg?.ready && member && real && !cfg.realOpen;
  // A password can be sent only from the site's own HTTPS address. Said before anything is typed, with the way there.
  const elsewhere = !!cfg?.ready && member && !!cfg.address && cfg.address !== location.origin;
  const open = !!cfg?.ready && member && !locked && !elsewhere && list.length > 0;

  function choose(v: AccountType) {
    if (v === type) return;
    setType(v);
    setServer("");
    setError("");
    setWrong({});
    // What was typed for one kind of account is never sent to the other.
    if (secret.current) secret.current.value = "";
    setShown(false);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (working.current || !open) return;
    const login = loginOf(String(new FormData(e.currentTarget).get("login") ?? ""));
    const bad: typeof wrong = {};
    if (!chosen) bad.server = t("សូមជ្រើស Trading Server។", "Choose a trading server.");
    if (!login) bad.login = t("សូមបញ្ចូលលេខគណនី MT5។", "Enter your MT5 account number.");
    else if (!loginOk(login)) bad.login = selfProblem(t, "bad-login");
    if (!secret.current?.value) bad.password = t("សូមបញ្ចូល Investor Password។", "Enter your investor password.");
    setWrong(bad);
    setError("");
    const first = bad.server ? ".pickerbutton" : bad.login ? "input[name=login]" : bad.password ? "input[data-secret]" : "";
    if (first || !chosen) return form.current?.querySelector<HTMLElement>(first)?.focus();
    working.current = true;
    stopped.current = false;
    setShown(false);
    setStep("checking");
    try {
      // A slot is reserved first. The password leaves this field only after that, and only encrypted.
      const reserve = () => answer(post("reserve", { server: chosen.key, login }));
      let slot = await reserve();
      // The slot of a finished session is emptied first. That takes a few seconds.
      for (const end = Date.now() + 9e4; slot.body.error === "switching" && Date.now() < end && alive.current && !stopped.current; ) {
        setStep("waiting");
        await pause(2000);
        slot = await reserve();
      }
      if (stopped.current || !secret.current) {
        if (slot.ok) await post("cancel", {}).catch(() => {});
        throw Error("cancelled");
      }
      if (!slot.ok) throw Error(slot.body.error);
      const { lease, publicKey } = slot.body;
      const sealed = await seal(publicKey, lease, secret.current.value);
      if (secret.current) secret.current.value = "";
      setStep("connecting");
      const sent = await answer(post("connect", { lease, sealed }));
      if (!sent.ok) throw Error(stopped.current ? "cancelled" : sent.body.error);
      // This goes on when the member opens another page meanwhile: the server finishes the sign-in, and the site then knows the account.
      for (const end = Date.now() + 24e4; Date.now() < end; ) {
        await pause(1500);
        const a = await answer(fetch("/api/mt5/attempt?id=" + lease, { cache: "no-store" })).catch(() => null);
        if (!a) continue; // a phone can lose its network for a moment; the sign-in continues on the server
        if (!a.ok || a.body.state === "failed") throw Error(stopped.current ? "cancelled" : a.body.error);
        if (a.body.state === "live" && a.body.connection) {
          const s = sessionOf(a.body.connection);
          if (!alive.current) return set(s, true);
          setStep("live");
          if (live) return live(s);
          location.hash = "calendar";
          return set(s);
        }
      }
      throw Error("timeout");
    } catch (x) {
      const code = (x as Error).message;
      if (!alive.current) return;
      if (code === "bad-login") setWrong({ login: selfProblem(t, code) });
      else setError(code || "unknown");
    } finally {
      working.current = false;
      if (secret.current) secret.current.value = "";
      if (alive.current) setStep("");
    }
  }

  const saying: Record<Exclude<Step, "">, [bar: number, button: string, text: string]> = {
    checking: [1, t("កំពុងពិនិត្យ…", "Validating…"), t("1/3 កំពុងពិនិត្យគណនី…", "1/3 Checking the account…")],
    waiting: [1, t("កំពុងរង់ចាំម៉ាស៊ីន MT5…", "Waiting for the MT5 server…"), t("1/3 ម៉ាស៊ីន MT5 កំពុងរៀបចំកន្លែង…", "1/3 The MT5 server is preparing a place…")],
    connecting: [2, t("កំពុងភ្ជាប់…", "Connecting…"), t("2/3 កំពុងចូល និងពិនិត្យថាអានតែប៉ុណ្ណោះ… អាចប្រើពេលពីរបីនាទី", "2/3 Signing in and checking read-only access… this can take a few minutes")],
    live: [3, t("បានភ្ជាប់", "Connected"), t("3/3 ភ្ជាប់បានហើយ។", "3/3 Connected.")],
  };

  if (!cfg)
    return silent ? (
      <p className="mt5note bad" role="alert">
        <CircleAlert size={19} aria-hidden="true" />
        {selfProblem(t, "network")}
      </p>
    ) : (
      <Waiting t={t} rows={5} />
    );

  const states = { confirmed: t("ធ្លាប់ភ្ជាប់បាន", "Confirmed"), untested: t("មិនទាន់សាក", "Not tested yet"), unavailable: t("មិនអាចប្រើបាន", "Unavailable") };
  const types: [AccountType, string, string][] = [
    ["real", t("គណនីពិត", "Real Account"), t("ភ្ជាប់គណនីពិតដែលបានអនុម័ត។", "Connect an approved real account.")],
    ["demo", t("គណនីសាកល្បង", "Demo Account"), t("ភ្ជាប់គណនី Demo សម្រាប់វិភាគ។", "Connect a demo account for analysis.")],
  ];
  const now = step && saying[step];
  const field = (name: "login" | "password") => ({ "aria-invalid": !!wrong[name] || undefined, "aria-describedby": wrong[name] ? "mt5-bad-" + name : undefined });
  const why = (name: keyof typeof wrong) =>
    wrong[name] && (
      <small className="neg" id={"mt5-bad-" + name} role="alert">
        {wrong[name]}
      </small>
    );

  return (
    <form className="cloudflow mt5form" ref={form} onSubmit={submit} autoComplete="off" noValidate>
      {cfg.simulated && <p className="warning flat">{t("SIMULATED — គណនី និងទិន្នន័យសាកល្បង មិនមែន Broker ពិតទេ។", "SIMULATED — test accounts and test data, not a real broker.")}</p>}
      <div className="onebroker">
        <span>
          <img src="/brokers/lirunex.webp" alt="Lirunex" width={308} height={60} />
        </span>
        <small>MetaTrader 5</small>
      </div>
      {!cfg.ready && (
        <p className="mt5note warn" role="status">
          <CircleAlert size={19} aria-hidden="true" />
          {selfProblem(t, cfg.reason)}
        </p>
      )}
      <div className="field">
        <span id="mt5-type">{t("ប្រភេទគណនី", "Account type")}</span>
        <div
          className="mt5types"
          role="radiogroup"
          aria-labelledby="mt5-type"
          onKeyDown={(e) => {
            if (!/^Arrow/.test(e.key) || step) return;
            e.preventDefault();
            const other = real ? "demo" : "real";
            choose(other);
            e.currentTarget.querySelector<HTMLElement>(`[data-type=${other}]`)?.focus();
          }}
        >
          {types.map(([v, name, text]) => (
            <button type="button" role="radio" key={v} data-type={v} aria-checked={type === v} tabIndex={type === v ? 0 : -1} disabled={!!step} onClick={() => choose(v)}>
              <i aria-hidden="true" />
              <span>
                <b>
                  {name} <TypeBadge real={v === "real"} />
                </b>
                <small>{text}</small>
              </span>
            </button>
          ))}
        </div>
      </div>
      {list.length > 0 ? (
        <div className="field">
          Trading server
          <Picker
            t={t}
            label="Trading server"
            value={chosen?.key ?? ""}
            empty={t("ជ្រើស Server", "Choose a server")}
            disabled={!!step}
            invalid={wrong.server && "mt5-bad-server"}
            change={(v) => {
              setServer(v);
              setWrong((w) => ({ ...w, server: undefined }));
            }}
            choices={list.map((s) => ({
              value: s.key,
              text: s.server,
              label: (
                <>
                  <span className="servername">{s.server}</span>
                  <em className={"servertag " + serverState(s, locked)}>{states[serverState(s, locked)]}</em>
                </>
              ),
            }))}
          />
          {why("server")}
          {open && chosen && !chosen.free && <small>{selfProblem(t, "all-busy")}</small>}
        </div>
      ) : (
        cfg.ready &&
        !locked && (
          <p className="mt5note">
            <Info size={19} aria-hidden="true" />
            {!member
              ? t("សូមចូលគណនីគេហទំព័រ ដើម្បីដឹងថាអាចភ្ជាប់គណនីពិតបានឬទេ។", "Sign in to the website to see whether you can connect a real account.")
              : real
                ? t("មិនទាន់មាន Server Real របស់ Lirunex ដែលបានផ្ទៀងផ្ទាត់ និងបើកសម្រាប់គណនីអ្នកទេ។", "No verified Lirunex real server is open to you yet.")
                : t("មិនទាន់មាន Server Demo របស់ Lirunex ដែលបានផ្ទៀងផ្ទាត់ទេ។ ម្ចាស់គេហទំព័រត្រូវបើកវាជាមុនសិន។", "There is no verified Lirunex demo server yet. The site owner has to open it first.")}
          </p>
        )
      )}
      {cfg.pilot && cfg.enabled && (
        <p className="mt5note">
          <Info size={19} aria-hidden="true" />
          {t("ក្នុងពេលសាកល្បង មានតែគណនីដែលបានអនុម័តទេដែលអាចភ្ជាប់បាន។", "Access is limited to approved accounts during the pilot.")}
        </p>
      )}
      {locked ? (
        <p className="mt5note warn" role="status">
          <CircleAlert size={19} aria-hidden="true" />
          {selfProblem(t, "real-locked")}
        </p>
      ) : (
        <>
          {open && real && (
            <p className="warning flat">{t("REAL — នេះជាគណនីលុយពិត។ ប្រើតែ Investor Password។ Master Password អាចជួញដូរបាន។", "REAL — this is a real-money account. Use only the investor password. A master password can trade.")}</p>
          )}
          <label className="field">
            MT5 Login
            <input
              name="login"
              disabled={!open || !!step}
              inputMode="numeric"
              maxLength={32} /* longer than a number can be: a wrong one is refused, never cut to another number */
              autoComplete="off"
              placeholder={again ? t("លេខគណនី", "Account number") + " " + again.account : t("បញ្ចូលលេខគណនី MT5", "Enter MT5 account number")}
              {...field("login")}
            />
            {why("login")}
          </label>
          <div className="field">
            <label htmlFor="mt5-secret">Investor Password</label>
            <div className="mt5secret">
              <input
                id="mt5-secret"
                ref={secret}
                data-secret=""
                disabled={!open || !!step}
                type={shown ? "text" : "password"}
                maxLength={64}
                autoComplete="new-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                data-1p-ignore
                data-lpignore="true"
                placeholder={t("បញ្ចូល Investor Password", "Enter investor password")}
                {...field("password")}
              />
              <button type="button" className="ic" disabled={!open || !!step} aria-pressed={shown} aria-controls="mt5-secret" aria-label={shown ? t("លាក់លេខសម្ងាត់", "Hide password") : t("បង្ហាញលេខសម្ងាត់", "Show password")} onClick={() => setShown(!shown)}>
                {shown ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {why("password")}
          </div>
          <div className="mt5safe">
            <ShieldCheck size={24} aria-hidden="true" />
            <div>
              <p>{t("ប្រើតែ Investor Password ប៉ុណ្ណោះ។ កុំបញ្ចូលលេខសម្ងាត់ជួញដូរ ឬលេខសម្ងាត់ដកប្រាក់។", "Use only your investor password. Never enter your trading or withdrawal password.")}</p>
              <Unfold look="link" title={t("របៀបរក Investor Password របស់អ្នក", "How to find your investor password")}>
                <FindPassword t={t} />
              </Unfold>
              <Unfold look="link" title={t("របៀបដែលការភ្ជាប់នេះដំណើរការ", "How this connection works")}>
                <HowItWorks t={t} />
              </Unfold>
            </div>
          </div>
          {now && (
            <div className="step" role="status">
              {/* One bar for each step of the server. No percentage: nobody knows how long the broker takes. */}
              <div className="steps" aria-hidden="true">
                {[1, 2, 3].map((n) => (
                  <i key={n} className={n < now[0] || now[0] === 3 ? "done" : n === now[0] ? "now" : ""} />
                ))}
              </div>
              <small>{now[2]}</small>
            </div>
          )}
          {error && (
            <p className={"mt5note" + (error === "cancelled" ? "" : " bad")} role="alert">
              {error === "cancelled" ? <Info size={19} aria-hidden="true" /> : <CircleAlert size={19} aria-hidden="true" />}
              {selfProblem(t, error)}
            </p>
          )}
          {!member ? (
            <div className="mt5guest">
              <p>{t("គណនីគេហទំព័រ និងគណនី MT5 ជារឿងពីរផ្សេងគ្នា។ សូមចូលគណនីគេហទំព័រជាមុនសិន រួចភ្ជាប់ MT5 នៅទីនេះ។", "Your website account and your MT5 account are two different things. Sign in to the website first, then connect MT5 here.")}</p>
              {signIn ? (
                <button type="button" className="primary" onClick={signIn}>
                  <LogIn size={18} /> {t("ចូលគណនីគេហទំព័រ", "Sign in to the website")}
                </button>
              ) : (
                <a className="primary" href="/signin-with-chatgpt?return_to=%2F%23accounts">
                  <LogIn size={18} /> {t("ចូលគណនីគេហទំព័រ", "Sign in to the website")}
                </a>
              )}
            </div>
          ) : elsewhere ? (
            <div className="mt5guest">
              <p>{selfProblem(t, "https-required")}</p>
              <a className="primary" href={cfg.address + "/#accounts"}>
                {t("បើកអាសយដ្ឋានផ្លូវការ", "Open the official address")}
              </a>
              <small>{t("អ្នកនឹងត្រូវចូលគណនីនៅទីនោះម្ដងទៀត។", "You will have to sign in again there.")}</small>
            </div>
          ) : (
            <button className="primary" disabled={!!step || !open || (!!chosen && !chosen.free)} aria-busy={!!step}>
              {step && step !== "live" && <Spinner />}
              {now ? now[1] : t("ភ្ជាប់គណនី", "Connect Account")}
            </button>
          )}
          {step && step !== "live" && (
            <button
              type="button"
              className="outline"
              onClick={() => {
                stopped.current = true;
                post("cancel", {}).catch(() => {});
              }}
            >
              {t("បោះបង់", "Cancel")}
            </button>
          )}
        </>
      )}
    </form>
  );
}
