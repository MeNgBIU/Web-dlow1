"use client";
import { Check, Cloud, Download, ExternalLink, Laptop, PlugZap, Search, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { BRAND } from "@/lib/brand";
import { bridge, sessionOf, type Session } from "@/lib/data";
import { THEMES, type ThemeId } from "@/lib/themes";
import { LinkedAccounts } from "./Accounts";
import SelfConnect from "./SelfConnect";
import { Modal, type T } from "./ui";

/** The Windows bridge (same PC, 127.0.0.1:18741) reports only an account number and a currency, never the broker. This site
 *  takes Lirunex accounts only and cannot check that there, so the bridge is not offered for new connections. */
const BRIDGE_OFFERED: boolean = false;

/**
 * Read-only MT5 connection: the owner's self-hosted MT5 server (no install). MetaApi's hosted page is a second way when the
 * owner has turned it on, and the Windows bridge a third (BRIDGE_OFFERED; its code stays in this tab's memory).
 */
export function Connect({ t, session, reconnect, close, set }: { t: T; session: Session | null; reconnect?: boolean; close: () => void; set: (s: Session | null, keepOpen?: boolean) => void }) {
  return (
    <Modal title={t("ភ្ជាប់ MetaTrader 5", "Connect MetaTrader 5")} close={close}>
      <ConnectForm t={t} session={session} reconnect={reconnect} set={set} />
    </Modal>
  );
}

/** The same contents without the dialog, for the accounts page. It gives `live`, to show the result itself, and `signIn` for a guest. */
export function ConnectForm({ t, session, reconnect, set, signIn, live }: { t: T; session: Session | null; reconnect?: boolean; set: (s: Session | null, keepOpen?: boolean) => void; signIn?: () => void; live?: (s: Session) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [method, setMethod] = useState<"self" | "cloud" | "bridge">("self");
  const [cloud, setCloud] = useState(false);
  const self = session?.provider === "self-hosted";
  useEffect(() => {
    fetch("/api/broker/config", { cache: "no-store" })
      .then((r) => r.json())
      .then((c) => setCloud(!!c.available))
      .catch(() => {});
  }, []);
  return (
    <>
      {session && self ? (
        <LinkedAccounts t={t} session={session} set={set} start={reconnect ? session.id : undefined} />
      ) : session ? (
        <>
          <p>
            {[session.broker, session.server].filter(Boolean).join(" · ")}
            {session.broker && <br />}
            {session.account} · {session.currency}
          </p>
          {session.real && <p className="warning flat">LIVE — {t("គណនីលុយពិត អានតែប៉ុណ្ណោះ", "real-money account, read only")}</p>}
          {session.simulated && <p className="warning flat">SIMULATED — {t("ទិន្នន័យសាកល្បង", "test data, not a real broker")}</p>}
          <small>{session.kind === "cloud" ? t("តាមរយៈ MetaApi · អានតែប៉ុណ្ណោះ", "Via MetaApi · read only") : t("តាមរយៈ Windows Bridge · អានតែប៉ុណ្ណោះ", "Via Windows bridge · read only")}</small>
          {error && <small className="neg">{error}</small>}
          <button
            className="primary"
            disabled={busy}
            onClick={async () => {
              if (session.kind === "cloud") {
                setBusy(true);
                setError("");
                const r = await fetch("/api/broker/disconnect", { method: "POST", headers: { "X-Angkor": "broker-connect" } }).catch(() => null);
                setBusy(false);
                if (!r?.ok) return setError(t("មិនអាចផ្តាច់បាន។ សូមព្យាយាមម្ដងទៀត។", "Could not disconnect. Please try again."));
              }
              set(null);
            }}
          >
            {t("ផ្តាច់ការភ្ជាប់", "Disconnect")}
          </button>
        </>
      ) : (
        <>
          {(cloud || BRIDGE_OFFERED) && (
            <div className="mode ways">
              <button className={method === "self" ? "chosen" : ""} onClick={() => setMethod("self")}>
                <PlugZap size={16} /> {t("MT5 អនឡាញ", "Online MT5")}
              </button>
              {cloud && (
                <button className={method === "cloud" ? "chosen" : ""} onClick={() => setMethod("cloud")}>
                  <Cloud size={16} /> MetaApi
                </button>
              )}
              {BRIDGE_OFFERED && (
                <button className={method === "bridge" ? "chosen" : ""} onClick={() => setMethod("bridge")}>
                  <Laptop size={16} /> Windows Bridge
                </button>
              )}
            </div>
          )}
          {method === "self" ? (
            <SelfConnect t={t} set={set} signIn={signIn} live={live} />
          ) : method === "cloud" ? (
            <CloudConnect t={t} set={set} />
          ) : (
        <>
          <p className="hint">
            <ShieldCheck size={19} />
            {t("អានតែទិន្នន័យ។ មិនត្រូវបញ្ចូលលេខសម្ងាត់ MT5 នៅទីនេះទេ។", "Read only. Never enter your MT5 password here.")}
          </p>
          <ol>
            <li>
              {t(
                "បើក MT5 លើ Windows ហើយចូលគណនីដែលអ្នកចង់មើល។ គួរប្រើ Investor Login។",
                "Open MT5 on Windows. Sign in to the right account, preferably with investor access.",
              )}
            </li>
            <li>
              {t(
                "ទាញយក និងពន្លាឯកសារ Bridge។ បើក Start.cmd លើកុំព្យូទ័រដដែល។ ត្រូវមាន Python 64-bit។",
                "Extract the bridge and run Start.cmd on the same PC. Requires 64-bit Python.",
              )}
            </li>
            <li>
              {t(
                "ចម្លងកូដដែលបង្ហាញក្នុងផ្ទាំង Bridge។ អនុញ្ញាត Local network access ប្រសិនបើ Browser សួរ។",
                "Paste the code from the bridge window. Allow local network access if your browser prompts you.",
              )}
            </li>
          </ol>
          <a className="outline" href="/Angkor-MT5-Bridge.zip" download={BRAND + "-MT5-Bridge.zip"}>
            <Download size={17} /> Windows Bridge (.zip)
          </a>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const token = String(new FormData(e.currentTarget).get("token")).trim();
              setBusy(true);
              setError("");
              try {
                const s = await bridge(token, "status");
                if (!s.account || !s.currency) throw Error();
                set({ kind: "bridge", token, account: s.account, currency: s.currency });
              } catch {
                setError(
                  t(
                    "មិនអាចភ្ជាប់បាន។ សូមពិនិត្យកូដ កម្មវិធី Bridge និងការអនុញ្ញាត Local network នៅលើ Windows។",
                    "Unable to connect. Check the code, running bridge and browser local network permission.",
                  ),
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="field">
              Bridge code
              <input
                required
                name="token"
                autoComplete="off"
                type="password"
                pattern="ATC-[A-Za-z0-9_\-]{32}"
                title="ATC- plus 32 characters"
                placeholder="ATC-…"
              />
            </label>
            {error && <small className="neg">{error}</small>}
            <button disabled={busy} className="primary">
              {busy ? "…" : t("ភ្ជាប់ MT5", "Connect MT5")}
            </button>
          </form>
          <small>{t("កូដប្រើសម្រាប់ផ្ទាំងនេះប៉ុណ្ណោះ។ បិទ Bridge ដើម្បីបញ្ឈប់ការភ្ជាប់។", "The code stays in this tab. Close the bridge to revoke access.")}</small>
        </>
          )}
        </>
      )}
    </>
  );
}

type Server = { name: string; type: "demo" | "real" | "unknown" };
const SEND = { "Content-Type": "application/json", "X-Angkor": "broker-connect" };

/**
 * MetaApi hosted flow: choose broker and server from the provider directory, then continue on MetaApi's own page
 * to enter the MT5 login and investor password. Back here, the server verifies the connection is read-only.
 */
function CloudConnect({ t, set }: { t: T; set: (s: Session | null) => void }) {
  const [state, setState] = useState<{ available: boolean; signedIn: boolean; pending: boolean; reason?: string } | null>(null);
  const [query, setQuery] = useState("Lirunex");
  const [brokers, setBrokers] = useState<{ broker: string; servers: Server[] }[] | null>(null);
  const [pick, setPick] = useState<{ broker: string; server: string } | null>(null);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [link, setLink] = useState("");

  useEffect(() => {
    Promise.all([fetch("/api/broker/config", { cache: "no-store" }).then((r) => r.json()), fetch("/api/broker/connection", { cache: "no-store" }).then((r) => r.json())])
      .then(([cfg, con]) => setState({ available: !!cfg.available, reason: cfg.reason, signedIn: !!con.signedIn, pending: ["creating", "pending"].includes(con.connection?.state) }))
      .catch(() => setState({ available: false, signedIn: false, pending: false, reason: "offline" }));
  }, []);

  const problem = (code: string) =>
    ({
      "unknown-server": t("Server នេះមិនមានក្នុងបញ្ជីរបស់អ្នកផ្ដល់សេវា។", "This server is not in the provider's directory."),
      "broker-unsupported": t("គេហទំព័រនេះទទួលតែគណនី Lirunex ប៉ុណ្ណោះ។", "This website takes Lirunex accounts only."),
      "already-connected": t("គណនីនេះបានភ្ជាប់រួចហើយ។", "An account is already connected."),
      "too-many-attempts": t("ព្យាយាមច្រើនពេកថ្ងៃនេះ។ សូមព្យាយាមថ្ងៃស្អែក។", "Too many attempts today. Please try again tomorrow."),
      "no-pending-connection": t("មិនមានការភ្ជាប់កំពុងរង់ចាំ។ សូមចាប់ផ្ដើមម្ដងទៀត។", "No connection is waiting. Please start again."),
      "provider-auth": t("អ្នកផ្ដល់សេវាបដិសេធការកំណត់របស់គេហទំព័រ។ សូមទាក់ទងម្ចាស់។", "The provider rejected this site's setup. Please contact the owner."),
    })[code] || t("មិនអាចភ្ជាប់បានទេនៅពេលនេះ។ សូមព្យាយាមម្ដងទៀត។", "Unable to connect right now. Please try again.");

  async function search(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    setPick(null);
    try {
      const r = await fetch("/api/broker/servers?q=" + encodeURIComponent(query.trim()), { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw Error(j.error);
      setBrokers(j.brokers);
    } catch (e) {
      setError(problem(String((e as Error).message)));
    } finally {
      setBusy(false);
    }
  }

  async function start() {
    if (!pick || !agree || busy) return;
    setBusy(true);
    setError("");
    setNote("");
    try {
      for (let i = 0; i < 10; i++) {
        const r = await fetch("/api/broker/connect", { method: "POST", headers: SEND, body: JSON.stringify(pick) });
        const j = await r.json();
        if (!r.ok) throw Error(j.error);
        if (j.link) {
          setLink(j.link);
          window.open(j.link, "_blank", "noopener,noreferrer");
          setState((s) => s && { ...s, pending: true });
          return;
        }
        setNote(t("កំពុងរៀបចំ…", "Preparing…"));
        await new Promise((res) => setTimeout(res, Math.min(30, j.retryAfter || 5) * 1000));
      }
      throw Error("timeout");
    } catch (e) {
      setError(problem(String((e as Error).message)));
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    setBusy(true);
    setError("");
    setNote("");
    try {
      const r = await fetch("/api/broker/verify", { method: "POST", headers: SEND });
      const j = await r.json();
      if (!r.ok) throw Error(j.error);
      const c = j.connection;
      if (c.state === "verified") return set(sessionOf(c));
      if (c.state === "blocked" && c.error === "broker-unsupported") throw Error(c.error);
      if (c.state === "blocked")
        return setError(
          t(
            "ការភ្ជាប់នេះមិនមែនអានតែប៉ុណ្ណោះ (អាចជួញដូរបាន) ដូច្នេះត្រូវបានបដិសេធ និងលុបចោល។ សូមប្រើ Investor Password។",
            "This connection was not read-only (trading was allowed), so it was refused and removed. Use the investor password.",
          ),
        );
      setNote(
        c.step === "waiting-for-user"
          ? t("មិនទាន់បានបញ្ចប់នៅលើ MetaApi ទេ។", "Not finished on MetaApi yet.")
          : t("កំពុងភ្ជាប់ទៅ Broker… សូមចុចពិនិត្យម្ដងទៀតក្នុងមួយភ្លែត។", "Connecting to the broker… check again in a moment."),
      );
    } catch (e) {
      setError(problem(String((e as Error).message)));
    } finally {
      setBusy(false);
    }
  }

  if (!state) return <p className="muted">…</p>;
  if (!state.available)
    return (
      <p className="hint">
        <ShieldCheck size={19} />
        {t(
          "ការភ្ជាប់តាមអនឡាញ (MetaApi) មិនទាន់បើកនៅលើគេហទំព័រនេះទេ — ម្ចាស់ត្រូវកំណត់គណនី MetaApi ជាមុនសិន។",
          "The online connection (MetaApi) is not enabled on this site yet — the owner must set up a MetaApi account first.",
        )}
      </p>
    );
  if (!state.signedIn)
    return (
      <>
        <p>{t("សូមចូលគណនីជាមុនសិន ដើម្បីភ្ជាប់ MT5 តាមអនឡាញ។", "Sign in first to connect MT5 online.")}</p>
        <a className="primary" href="/signin-with-chatgpt?return_to=%2F%23calendar">
          {t("ចូលគណនី", "Sign in")}
        </a>
      </>
    );
  if (state.pending)
    return (
      <div className="cloudflow">
        <p>
          {t(
            "បញ្ចប់ការបញ្ចូល MT5 Login និង Investor Password នៅលើទំព័រ MetaApi រួចត្រឡប់មកវិញ ហើយចុច «ពិនិត្យការភ្ជាប់»។",
            "Finish entering your MT5 login and investor password on the MetaApi page, then come back and press “Check connection”.",
          )}
        </p>
        {link && (
          <a className="outline" href={link} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={16} /> {t("បើកទំព័រ MetaApi ម្ដងទៀត", "Open the MetaApi page again")}
          </a>
        )}
        {note && <small>{note}</small>}
        {error && <small className="neg">{error}</small>}
        <button className="primary" disabled={busy} onClick={verify}>
          {busy ? "…" : t("ពិនិត្យការភ្ជាប់", "Check connection")}
        </button>
        <button
          className="outline"
          disabled={busy}
          onClick={async () => {
            await fetch("/api/broker/disconnect", { method: "POST", headers: SEND }).catch(() => {});
            setLink("");
            setState((s) => s && { ...s, pending: false });
          }}
        >
          {t("បោះបង់", "Cancel")}
        </button>
      </div>
    );
  return (
    <div className="cloudflow">
      <form className="finder" onSubmit={search}>
        <Search size={17} />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("ឈ្មោះ Server របស់ Lirunex", "Lirunex server name")} aria-label={t("ស្វែងរក Server", "Search servers")} />
        <button className="outline" disabled={busy || query.trim().length < 2}>
          {t("ស្វែងរក", "Search")}
        </button>
      </form>
      {brokers && !brokers.length && <small>{t("រកមិនឃើញក្នុងបញ្ជីរបស់អ្នកផ្ដល់សេវា។", "Not found in the provider's directory.")}</small>}
      {brokers && !!brokers.length && (
        <div className="serverlist" role="listbox" aria-label="Server">
          {brokers.flatMap((b) =>
            b.servers.map((s) => (
              <button
                key={b.broker + s.name}
                role="option"
                aria-selected={pick?.server === s.name && pick.broker === b.broker}
                className={pick?.server === s.name && pick.broker === b.broker ? "chosen" : ""}
                onClick={() => setPick({ broker: b.broker, server: s.name })}
              >
                <span>
                  <small>{b.broker}</small>
                  <br />
                  {s.name}
                </span>
                <em className={s.type}>{s.type === "demo" ? "Demo" : s.type === "real" ? t("គណនីពិត", "Live") : t("មិនច្បាស់", "Not stated")}</em>
              </button>
            )),
          )}
        </div>
      )}
      <p className="hint">
        <ShieldCheck size={19} />
        {t(
          `អ្នកនឹងបន្តទៅ MetaApi (metaapi.cloud) ដែលជាសេវាភាគីទីបី ដើម្បីបញ្ចូល MT5 Login និង Investor Password (អានតែប៉ុណ្ណោះ)។ កុំបញ្ចូល Master Password។ ${BRAND} ទទួលបាន៖ ឈ្មោះ Broker, Server, លេខគណនី (បិទមុខ), រូបិយប័ណ្ណ, ប្រវត្តិប្រតិបត្តិការ និងតម្លៃ។ ${BRAND} មិនដែលជួញដូរជំនួសអ្នកទេ។`,
          `You will continue on MetaApi (metaapi.cloud), a third-party service, to enter your MT5 login and investor (read-only) password. Never enter your master password. ${BRAND} receives: broker, server, masked account number, currency, trade history and prices. ${BRAND} never trades for you.`,
        )}
      </p>
      <label className="check">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        {t("ខ្ញុំយល់ព្រមបន្តទៅ MetaApi", "I agree to continue on MetaApi")}
      </label>
      {note && <small>{note}</small>}
      {error && <small className="neg">{error}</small>}
      <button className="primary" disabled={!pick || !agree || busy} onClick={start}>
        <ExternalLink size={17} /> {busy ? "…" : t("បន្តទៅ MetaApi", "Continue to MetaApi")}
      </button>
    </div>
  );
}

/** Theme picker with miniature charts and a selected check. */
export function Themes({ t, id, choose }: { t: T; id: ThemeId; choose: (id: ThemeId) => void }) {
  return (
      <div className="themes">
        {(Object.keys(THEMES) as ThemeId[]).map((k) => {
          const th = THEMES[k];
          return (
            <button key={k} aria-pressed={id === k} className="themeChoice" onClick={() => choose(k)}>
              <svg viewBox="0 0 104 67" aria-hidden="true" width="104" height="67">
                <rect width="104" height="67" rx="9" fill={th.canvas} />
                <path d="M0 13H104M15 13V67" stroke={th.grid} strokeWidth="1.5" />
                <rect x="5" y="5" width="19" height="4" rx="2" fill={th.accent} />
                <rect x="79" y="4" width="19" height="6" rx="2" fill={th.accent} />
                {[18, 31, 44].map((y) => (
                  <rect key={y} x="4" y={y} width="7" height="7" rx="2" fill={y === 18 ? th.accent : th.grid} />
                ))}
                {[48, 43, 38, 42, 44, 34, 29, 32, 27].map((y, i) => (
                  <g key={i} stroke={i === 3 || i === 4 || i === 7 ? th.down : th.up}>
                    <path d={"M" + (26 + 8 * i) + " " + (y - 8) + "v17"} />
                    <path d={"M" + (26 + 8 * i) + " " + (y - 4) + "v9"} strokeWidth="4.5" />
                  </g>
                ))}
              </svg>
              <span>
                <strong>{th.name}</strong>
                <small>
                  {k === "light"
                    ? t("ស ប្រផេះស្រាល និងខៀវ", "White, mist gray and blue")
                    : k === "midnight"
                      ? t("ខៀវចាស់ និងខៀវភ្លឺ", "Navy and bright blue")
                      : t("ខ្មៅ និងបៃតងខ្ចី", "Charcoal and mint")}
                </small>
              </span>
              <i>{id === k && <Check size={14} strokeWidth={3} />}</i>
            </button>
          );
        })}
      </div>
  );
}
