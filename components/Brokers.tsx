"use client";
import { Building2, Check, Clock3, Copy, Earth, Eye, EyeOff, Info, Link2, LockKeyhole, MousePointerClick, BookUser, Plus, RefreshCw, SquarePen, Trash2, UserRoundPlus } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { BRAND } from "@/lib/brand";
import { ACCENTS, blankBroker, brokerLogo, httpsHost, initials, LIRUNEX_URL, PLATFORMS, type Broker } from "@/lib/brokers";
import BrokerArt from "./BrokerArt";
import { Modal, Spinner, type T } from "./ui";

type Listing = { brokers: Broker[]; canManage: boolean; hasPersonalLinks: boolean; signIn?: string };

function BrokerCard({ item, t, preview = false, children }: { item: Broker; t: T; preview?: boolean; children?: ReactNode }) {
  const name = item.name.trim();
  const host = httpsHost(item.url);
  const label = t("បង្កើតគណនី", "Create account");
  const logo = brokerLogo(name, host);
  const img = logo && <img src={logo} alt={name} width={308} height={60} />;
  const link =
    host && !preview && item.published
      ? {
          href: item.url,
          target: "_blank",
          rel: "noopener noreferrer nofollow sponsored",
          "aria-label": label + " · " + name + " " + t("បើកក្នុងផ្ទាំងថ្មី", "(opens in a new tab)"),
        }
      : null;
  const domain = host && (
    <span className="br-domain">
      <Earth size={14} />
      {host}
    </span>
  );
  return (
    <article className="br-card" data-accent={item.accent}>
      <div className="br-card-body">
        {img ? (
          <div className="br-wordmark">
            <h3>{link ? <a {...link}>{img}</a> : img}</h3>
            {domain}
          </div>
        ) : (
          <div className="br-id">
            <div aria-hidden="true" className="br-monogram">
              {initials(name) || <Building2 />}
            </div>
            <div>
              <h3>{name || t("ឈ្មោះ Broker", "Broker name")}</h3>
              {domain}
            </div>
          </div>
        )}
        {item.description && <p>{item.description}</p>}
        {item.platform && <span className="br-platform">{item.platform}</span>}
      </div>
      <div className="br-cta">
        {link ? (
          <a {...link} className="primary">
            <UserRoundPlus size={19} />
            {label}
          </a>
        ) : preview ? (
          <div className="primary br-sample">
            <UserRoundPlus size={19} />
            {label}
          </div>
        ) : null}
      </div>
      {children}
    </article>
  );
}

function Steps({ t }: { t: T }) {
  const steps: [typeof Building2, string, string][] = [
    [
      Building2,
      t("ពិនិត្យ Lirunex", "Review Lirunex"),
      t("ពិនិត្យអាជ្ញាបណ្ណ ថ្លៃសេវា និងលក្ខខណ្ឌរបស់ Lirunex។", "Review Lirunex’s license, fees and account terms."),
    ],
    [
      MousePointerClick,
      t("ចុច «បង្កើតគណនី»", "Select “Create account”"),
      t("តំណណែនាំនឹងបើកគេហទំព័ររបស់ Lirunex ក្នុងផ្ទាំងថ្មី។", "The referral link opens the Lirunex website in a new tab."),
    ],
    [
      BookUser,
      t("បំពេញព័ត៌មាន", "Complete registration"),
      t("បំពេញបែបបទ និងផ្ទៀងផ្ទាត់អត្តសញ្ញាណនៅលើគេហទំព័ររបស់ Lirunex។", "Complete the form and verify your identity on the Lirunex website."),
    ],
  ];
  return (
    <section className="br-steps">
      <h2>{t("របៀបបង្កើតគណនី", "How to open an account")}</h2>
      <div className="br-instructions">
        {steps.map(([Icon, title, text]) => (
          <div key={title}>
            <span>
              <Icon size={23} />
            </span>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** The Lirunex page: the only broker this site works with. The configured owner also gets the editor. */
export default function Brokers({ t, children }: { t: T; children: ReactNode }) {
  const [data, setData] = useState<Listing | null>(null);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const [personal, setPersonal] = useState(false);
  const [visitorView, setVisitorView] = useState(false);
  const [editing, setEditing] = useState<Broker | null>(null);
  const [confirm, setConfirm] = useState<{ item: Broker; action: "hide" | "remove" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [notice, setNotice] = useState("");
  const manage = !!data?.canManage && !visitorView;
  const cards = (data?.brokers || []).filter((b) => manage || b.published);
  const anyPublished = cards.some((b) => b.published);
  const close = () => {
    if (busy) return;
    setEditing(null);
    setConfirm(null);
    setError("");
  };
  const addLabel = t("បន្ថែម Lirunex", "Add Lirunex");
  const publishLabel = t("ផ្សាយ", "Publish");
  const retry = () => {
    setFailed(false);
    setReload((n) => n + 1);
  };

  useEffect(() => {
    const ctl = new AbortController();
    (async () => {
      try {
        const r = await fetch("/api/brokers", { cache: "no-store", signal: ctl.signal });
        if (!r.ok) throw Error();
        const j = await r.json();
        if (!ctl.signal.aborted) {
          setData(j);
          setFailed(false);
        }
      } catch {
        if (!ctl.signal.aborted) setFailed(true);
      }
    })();
    return () => ctl.abort();
  }, [reload]);
  // Visitors see owner changes within a minute (and when the tab becomes visible).
  useEffect(() => {
    if (manage || editing || confirm || personal) return;
    const refresh = () => {
      if (!document.hidden) setReload((n) => n + 1);
    };
    document.addEventListener("visibilitychange", refresh);
    const id = setInterval(refresh, 6e4);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      clearInterval(id);
    };
  }, [manage, editing, confirm, personal]);
  useEffect(() => {
    if (notice) {
      const id = setTimeout(() => setNotice(""), 3500);
      return () => clearTimeout(id);
    }
  }, [notice]);

  function patch(p: Partial<Broker>) {
    setEditing((b) => b && { ...b, ...p });
    setError("");
  }
  async function send(item: Broker, op: "save" | "hide" | "remove", publish = false) {
    if (!manage || busy) return;
    setError("");
    const { id, updated, name, description, platform, accent } = item;
    const url = item.url.trim();
    if (op === "save") {
      if (!name.trim()) return setError(t("សូមបញ្ចូលឈ្មោះ Broker។", "Enter a broker name."));
      if ((url || publish) && !httpsHost(url))
        return setError(t("សូមបញ្ចូល Referral Link ដែលចាប់ផ្ដើមដោយ https:// ឱ្យបានត្រឹមត្រូវ។", "Enter a valid HTTPS referral link to publish."));
    }
    const body =
      op === "save"
        ? { op, name, url, description, platform, accent, published: publish, prior: id ? { id, updated } : null }
        : { op, id, updated };
    setBusy(true);
    try {
      const r = await fetch("/api/brokers", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Angkor": "broker-editor" },
        body: JSON.stringify(body),
      });
      if (r.status === 409) {
        setReload((n) => n + 1);
        return setError(t("កាតនេះបានផ្លាស់ប្តូរ។ សូមបិទ ហើយជ្រើសកាតម្តងទៀត។", "This card changed. Close and reopen the latest card."));
      }
      if (r.status === 401 || r.status === 403) return setError(t("សូមចូលគណនីម្ចាស់គេហទំព័រម្តងទៀត។", "Please sign in again as the site owner."));
      if (r.status === 400 && (await r.json()).error === "broker-unsupported") return setError(t("ទំព័រនេះសម្រាប់ Lirunex តែប៉ុណ្ណោះ។ សូមទុកឈ្មោះជា Lirunex។", "This page is for Lirunex only. Keep the name Lirunex."));
      if (!r.ok) throw Error();
      const saved: Broker = await r.json();
      setData((d) => {
        if (!d) return null;
        const rest = d.brokers.filter((b) => b.id !== saved.id);
        return { ...d, brokers: op === "remove" ? rest : [saved, ...rest].sort((a, b) => b.created - a.created) };
      });
      setNotice(
        op === "remove"
          ? t("បានលុបកាត។", "Card removed.")
          : op === "hide"
            ? t("បានផ្អាកការផ្សាយ។", "Card unpublished.")
            : publish
              ? t("បានផ្សាយកាតជាសាធារណៈ។", "Card published.")
              : t("បានរក្សាទុកជាព្រាង។", "Draft saved."),
      );
      setEditing(null);
      setConfirm(null);
    } catch {
      setError(t("មិនអាចរក្សាទុកបាន។ សូមពិនិត្យការភ្ជាប់ ហើយសាកម្តងទៀត។", "Unable to save. Check your connection and try again."));
    } finally {
      setBusy(false);
    }
  }
  function controls(item: Broker) {
    return (
      <footer className="br-controls">
        <span className={item.published ? "pos" : ""}>{item.published ? t("បានផ្សាយ", "Published") : t("ព្រាង", "Draft")}</span>
        <div className="grow" />
        <button type="button" className="br-text" onClick={() => setEditing(item)}>
          <SquarePen size={16} />
          {item.published ? t("កែប្រែ", "Edit") : t("កែ និងផ្សាយ", "Edit & publish")}
        </button>
        {item.url && (
          <button
            className="ic"
            title={t("ចម្លងតំណ", "Copy referral link")}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(item.url);
                setCopied(item.id);
                setTimeout(() => setCopied(""), 2e3);
              } catch {
                setEditing(item);
              }
            }}
          >
            {copied === item.id ? <Check className="pos" /> : <Copy />}
          </button>
        )}
        {item.published && (
          <button className="ic" title={t("ផ្អាកការផ្សាយ", "Unpublish")} onClick={() => setConfirm({ item, action: "hide" })}>
            <EyeOff />
          </button>
        )}
        <button className="ic br-delete" title={t("លុបកាត", "Delete card")} onClick={() => setConfirm({ item, action: "remove" })}>
          <Trash2 />
        </button>
      </footer>
    );
  }

  if (personal && data?.hasPersonalLinks)
    return (
      <>
        <div className="br-personal">
          <button
            className="outline"
            onClick={() => {
              setPersonal(false);
              retry();
            }}
          >
            <Earth size={18} />
            {t("ត្រឡប់ទៅបញ្ជីសាធារណៈ", "Return to public listings")}
          </button>
          <span>{t("តំណផ្ទាល់ខ្លួនអាចមើលឃើញតែអ្នកប៉ុណ្ណោះ។", "Personal links are visible only to you.")}</span>
        </div>
        {children}
      </>
    );

  return (
    <div className="scrollpage">
      <div className="brokers">
        <header className="br-banner">
          <div className="br-intro">
            <h2>{t("Lirunex — Broker របស់យើង", "Lirunex — our broker")}</h2>
            {anyPublished ? (
              <p>
                {t(
                  "ចុច «បង្កើតគណនី» ដើម្បីចុះឈ្មោះជាមួយ Lirunex តាមតំណណែនាំរបស់យើង។ គណនី MT5 របស់ Lirunex អាចភ្ជាប់មើល P&L នៅគេហទំព័រនេះបាន។",
                  "Select “Create account” to register with Lirunex through our referral link. Lirunex MT5 accounts are the ones this website can show P&L for.",
                )}
              </p>
            ) : manage ? (
              <p>
                {t(
                  "បន្ថែម Lirunex និងតំណចុះឈ្មោះរបស់អ្នក។ អ្នកអាចរក្សាទុកជាព្រាង រួចផ្សាយនៅពេលរួចរាល់។",
                  "Add Lirunex and your registration link. Save a draft or publish it when you’re ready.",
                )}
              </p>
            ) : !failed && data ? (
              <div className="br-soon">
                <Clock3 size={19} />
                {t("តំណចុះឈ្មោះនឹងមាននៅទីនេះឆាប់ៗនេះ។", "Registration links will be available here soon.")}
              </div>
            ) : null}
          </div>
          <BrokerArt />
        </header>
        {data?.canManage && (
          <div className="br-actions">
            <h2>{manage ? t("គ្រប់គ្រង Broker", "Manage brokers") : t("ទិដ្ឋភាពអ្នកចូលមើល", "Visitor preview")}</h2>
            <div className="grow" />
            <button
              className="outline"
              onClick={() => {
                setVisitorView(!visitorView);
                setNotice("");
              }}
            >
              {visitorView ? <SquarePen size={17} /> : <Eye size={18} />}
              {visitorView ? t("ត្រឡប់ទៅកែប្រែ", "Back to editor") : t("មើលជាភ្ញៀវ", "View as visitor")}
            </button>
            {manage && !!data && !cards.length && (
              <button className="primary" onClick={() => setEditing({ ...blankBroker(), name: "Lirunex", url: LIRUNEX_URL })}>
                <Plus size={19} />
                {addLabel}
              </button>
            )}
          </div>
        )}
        {failed ? (
          <div className="br-message" role="alert">
            {t("មិនអាចផ្ទុកបញ្ជី Broker បានទេ។", "Unable to load brokers.")}
            <button className="outline" onClick={retry}>
              <RefreshCw size={16} />
              {t("សាកម្តងទៀត", "Retry")}
            </button>
          </div>
        ) : data ? null : (
          <div className="br-message" role="status">
            {t("កំពុងផ្ទុក…", "Loading…")}
          </div>
        )}
        {manage && notice && (
          <div className="br-saved" role="status">
            <Check size={17} />
            {notice}
          </div>
        )}
        {cards.length > 0 && (
          <div className={"br-grid" + (cards.length === 1 ? " single" : "")}>
            {cards.map((b) => (
              <BrokerCard key={b.id} item={b} t={t}>
                {manage ? controls(b) : null}
              </BrokerCard>
            ))}
          </div>
        )}
        {anyPublished && (
          <div className="br-referral">
            <Link2 size={18} />
            {t(
              BRAND + " អាចទទួលបានកម្រៃ ប្រសិនបើអ្នកចុះឈ្មោះតាមតំណណែនាំនេះ។",
              BRAND + " may receive a commission if you register through this link.",
            )}
          </div>
        )}
        <Steps t={t} />
        <div className="br-bottom">
          <div className="br-disclosure">
            <Info size={18} />
            <span>
              {t(
                "ការជួញដូរ Forex និង CFD មានហានិភ័យខាតបង់។ សូមពិនិត្យលក្ខខណ្ឌរបស់ Lirunex មុនបង្កើតគណនី។",
                "Forex and CFD trading involves risk of loss. Check Lirunex’s terms before opening an account.",
              )}
            </span>
          </div>
          {data?.signIn && (
            <a className="br-owner" target="_top" href={data.signIn}>
              <LockKeyhole size={15} />
              {t("ម្ចាស់គេហទំព័រ", "Owner sign-in")}
            </a>
          )}
          {data?.hasPersonalLinks && !visitorView && (
            <button className="br-owner" onClick={() => setPersonal(true)}>
              <LockKeyhole size={15} />
              {t("តំណផ្ទាល់ខ្លួន", "My private links")}
            </button>
          )}
        </div>
        {manage && editing && (
          <Modal title={editing.id ? t("កែព័ត៌មាន Broker", "Edit broker") : addLabel} close={close} wide>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(editing, "save", true);
              }}
            >
              <div className="br-edit">
                <div className="br-fields">
                  <label className="field">
                    {t("ឈ្មោះ Broker", "Broker name")}
                    <input autoFocus value={editing.name} name="broker" required maxLength={80} onChange={(e) => patch({ name: e.target.value })} />
                  </label>
                  <label className="field">
                    Referral Link
                    <input
                      type="text"
                      inputMode="url"
                      required
                      value={editing.url}
                      autoCapitalize="none"
                      spellCheck={false}
                      autoCorrect="off"
                      maxLength={4096}
                      placeholder="https://"
                      onChange={(e) => patch({ url: e.target.value })}
                    />
                  </label>
                  <label className="field">
                    {t("សេចក្ដីពិពណ៌នា (បើមាន)", "Description (optional)")}
                    <textarea value={editing.description} rows={3} maxLength={380} onChange={(e) => patch({ description: e.target.value })} />
                  </label>
                  <label className="field">
                    {t("កម្មវិធីជួញដូរ (បើមាន)", "Platform (optional)")}
                    <select value={editing.platform} onChange={(e) => patch({ platform: e.target.value })}>
                      {PLATFORMS.map((p) => (
                        <option key={p} value={p}>
                          {p || t("មិនបង្ហាញ", "None")}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="br-colors">
                    <span>{t("ពណ៌កាត", "Card color")}</span>
                    {ACCENTS.map((a) => (
                      <button key={a} type="button" data-accent={a} aria-pressed={a === editing.accent} aria-label={a} onClick={() => patch({ accent: a })}>
                        {a === editing.accent && <Check size={16} />}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="br-preview">
                  <h3>{t("មើលកាតជាមុន", "Card preview")}</h3>
                  <BrokerCard item={editing} t={t} preview />
                  <small>
                    {t(
                      "ពេលផ្សាយ អ្នកចូលមើលទាំងអស់អាចចុចតំណនេះ។ សូមពិនិត្យឈ្មោះគេហទំព័រ និងលេខកូដណែនាំជាមុន។",
                      "Publishing makes this link available to all visitors. Check the domain and referral code first.",
                    )}
                  </small>
                </div>
              </div>
              {error && (
                <div className="neg" role="alert">
                  {error}
                </div>
              )}
              <div className="br-form-actions">
                {!editing.published && (
                  <button type="button" className="outline" disabled={busy} onClick={() => send(editing, "save", false)}>
                    {t("រក្សាទុកជាព្រាង", "Save draft")}
                  </button>
                )}
                <button className="primary" disabled={busy} aria-busy={busy}>
                  {busy && <Spinner />}
                  <Earth size={18} />
                  {busy ? t("កំពុងរក្សាទុក…", "Saving…") : editing.published ? t("ផ្សាយការកែប្រែ", "Publish changes") : publishLabel}
                </button>
              </div>
            </form>
          </Modal>
        )}
        {manage && confirm && (
          <Modal title={confirm.action === "remove" ? t("លុបកាតនេះ?", "Delete this card?") : t("ផ្អាកការផ្សាយ?", "Unpublish this card?")} close={close}>
            <h3>{confirm.item.name}</h3>
            <p>
              {confirm.action === "remove"
                ? t("កាត និងតំណនេះនឹងត្រូវលុបជាអចិន្ត្រៃយ៍។", "This card and its link will be permanently removed.")
                : t("កាតនេះនឹងត្រូវរក្សាទុកជាព្រាង។ អ្នកអាចផ្សាយវាម្តងទៀតនៅពេលក្រោយ។", "The card will return to drafts. You can publish it again later.")}
            </p>
            {error && (
              <div className="neg" role="alert">
                {error}
              </div>
            )}
            <div className="br-form-actions">
              <button className="outline" disabled={busy} onClick={close}>
                {t("បោះបង់", "Cancel")}
              </button>
              <button
                className={"primary " + (confirm.action === "remove" ? "br-confirm-remove" : "")}
                disabled={busy}
                onClick={() => send(confirm.item, confirm.action)}
              >
                {confirm.action === "remove" ? t("លុបកាត", "Delete card") : t("ផ្អាកការផ្សាយ", "Unpublish")}
              </button>
            </div>
          </Modal>
        )}
      </div>
    </div>
  );
}
