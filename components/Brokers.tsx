"use client";
import { Building2, ChartNoAxesColumnIncreasing, Check, Copy, Earth, ExternalLink, Eye, EyeOff, Info, Landmark, Link, Link2, LockKeyhole, Plus, RefreshCw, Settings, SquarePen, Trash2, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from "react";
import { BRAND } from "@/lib/brand";
import { ACCENTS, blankBroker, brokerLogo, brokerSite, httpsHost, initials, LIRUNEX_URL, PLATFORMS, type Broker } from "@/lib/brokers";
import { Modal, Spinner, type T } from "./ui";

type Listing = { brokers: Broker[]; canManage: boolean; hasPersonalLinks: boolean; signIn?: string };

/** The referral link of a published listing: a new tab that gets no handle on this page. */
function signupLink(item?: Broker) {
  if (!item?.published || !httpsHost(item.url)) return null;
  return { href: item.url, target: "_blank", rel: "noopener noreferrer nofollow sponsored" };
}
const NewTab = ({ t }: { t: T }) => <span className="br-hidden"> ({t("បើកក្នុងផ្ទាំងថ្មី", "opens in a new tab")})</span>;

/** Logo, name and text of a listing: in the large card, and in the editor as a preview. `children`: its buttons. */
function Profile({ item, t, draft, children }: { item: Broker; t: T; draft?: boolean; children?: ReactNode }) {
  const name = item.name.trim();
  const logo = brokerLogo(name, httpsHost(item.url));
  return (
    <div className="br-profile">
      {logo ? (
        <img className="br-logo" src={logo} alt="" width={308} height={60} />
      ) : (
        <div aria-hidden="true" className="br-monogram" data-accent={item.accent}>
          {initials(name) || <Building2 />}
        </div>
      )}
      <h2>
        {name || t("ឈ្មោះ Broker", "Broker name")}
        {draft && <small className="br-draft">{t("ព្រាង", "Draft")}</small>}
      </h2>
      <p className="br-kind">
        {t("Broker ដែលគាំទ្រ", "Supported broker")} <i>·</i> {!item.platform || item.platform === "MT5" ? "MetaTrader 5" : item.platform}
      </p>
      <p className="br-about">
        {item.description || t("ភ្ជាប់គណនី MT5 របស់ Lirunex ដើម្បីតាមដានប្រវត្តិជួញដូរ និង P&L របស់អ្នក។", "Connect your Lirunex MT5 account to track your trade history and P&L.")}
      </p>
      <div className="br-buttons">{children}</div>
    </div>
  );
}

function GettingStarted({ item, ready, t }: { item?: Broker; ready: boolean; t: T }) {
  const link = signupLink(item);
  const steps: { color: string; Icon: LucideIcon; title: string; text: string; to: AnchorHTMLAttributes<HTMLAnchorElement> | null }[] = [
    {
      color: "blue",
      Icon: Landmark,
      title: t("បើកគណនី", "Open an account"),
      text: ready && !link ? t("តំណចុះឈ្មោះនឹងមាននៅទីនេះឆាប់ៗនេះ។", "The registration link will be available here soon.") : t("ចុះឈ្មោះនៅលើគេហទំព័ររបស់ Lirunex។", "Register on the Lirunex website."),
      to: link,
    },
    { color: "teal", Icon: Link, title: t("ភ្ជាប់ MT5", "Connect MT5"), text: t("ប្រើគណនី Real ឬ Demo ដែលអ្នកមានស្រាប់។", "Use your existing Real or Demo account."), to: { href: "#accounts" } },
    {
      color: "purple",
      Icon: ChartNoAxesColumnIncreasing,
      title: t("តាមដាន P&L របស់អ្នក", "Track your P&L"),
      text: t("មើលប្រវត្តិជួញដូរដែលបានធ្វើសមកាលកម្ម និងលទ្ធផលប្រចាំថ្ងៃនៅក្នុង " + BRAND + "។", "View your synced trade history and daily results in " + BRAND + "."),
      to: { href: "#calendar" },
    },
  ];
  return (
    <section aria-labelledby="br-start">
      <h2 id="br-start">{t("ចាប់ផ្ដើម", "Getting started")}</h2>
      <div className="br-steps">
        {steps.map(({ color, Icon, title, text, to }) => {
          const inside = (
            <>
              <span className="br-tile">
                <Icon />
              </span>
              <span>
                <b>{title}</b>
                <span>{text}</span>
                {to?.target && <NewTab t={t} />}
              </span>
            </>
          );
          return to ? (
            <a key={color} className="br-step" data-color={color} {...to}>
              {inside}
            </a>
          ) : (
            <div key={color} className="br-step" data-color={color}>
              {inside}
            </div>
          );
        })}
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
  const [managing, setManaging] = useState(false);
  const [editing, setEditing] = useState<Broker | null>(null);
  const [confirm, setConfirm] = useState<{ item: Broker; action: "hide" | "remove" } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [notice, setNotice] = useState("");
  const manage = !!data?.canManage && !visitorView;
  const cards = (data?.brokers || []).filter((b) => manage || b.published);
  // What everyone sees is the published listing; an administrator without one sees the newest draft.
  const main = cards.find((b) => b.published) ?? cards[0];
  const link = signupLink(main);
  const site = brokerSite(main?.url || LIRUNEX_URL);
  const manageButton = useRef<HTMLButtonElement>(null);
  /** Closes the editor or a question: the list of listings is behind it. */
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

  function closeList() {
    setManaging(false);
    setNotice("");
    manageButton.current?.focus({ preventScroll: true });
  }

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
      <li key={item.id} className="br-controls">
        <b>{item.name}</b>
        <span className={item.published ? "pos" : ""}>{!item.published ? t("ព្រាង", "Draft") : item === main ? t("បានផ្សាយ", "Published") : t("បានផ្សាយ · ទំព័របង្ហាញកាតថ្មីជាង", "Published · the page shows a newer one")}</span>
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
      </li>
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
        <div className="br-page">
          {data?.canManage && (
            <div className="br-admin" role="group" aria-label={t("សម្រាប់អ្នកគ្រប់គ្រង", "For administrators")}>
              {manage && (
                <button ref={manageButton} aria-haspopup="dialog" onClick={() => setManaging(true)}>
                  <Settings size={21} />
                  {t("គ្រប់គ្រង Broker", "Manage broker")}
                </button>
              )}
              <button
                onClick={() => {
                  setVisitorView(!visitorView);
                  setManaging(false);
                }}
              >
                {visitorView ? <SquarePen size={20} /> : <Eye size={21} />}
                {visitorView ? t("ត្រឡប់ទៅទិដ្ឋភាពអ្នកគ្រប់គ្រង", "Back to admin view") : t("មើលជាភ្ញៀវ", "View as visitor")}
              </button>
            </div>
          )}
          <article className="br-hero">
            <div className="br-top">
              <Profile item={main ?? { ...blankBroker(), name: "Lirunex", url: LIRUNEX_URL }} t={t} draft={manage && !!main && !main.published}>
                {link ? (
                  <a {...link} className="primary">
                    {t("បង្កើតគណនី", "Create account")}
                    <ExternalLink size={21} />
                    <NewTab t={t} />
                  </a>
                ) : data || failed ? null : (
                  <span className="primary br-wait" role="status" aria-label={t("កំពុងផ្ទុក…", "Loading…")}>
                    {t("បង្កើតគណនី", "Create account")}
                    <ExternalLink size={21} />
                  </span>
                )}
                <a className="outline" href="#accounts">
                  <Link2 size={23} />
                  {t("ភ្ជាប់ MT5", "Connect MT5")}
                </a>
              </Profile>
              <img className="br-art" src="/art/broker-laptop.webp" srcSet="/art/broker-laptop-small.webp 640w, /art/broker-laptop.webp 1096w" sizes="(max-width: 760px) 90vw, 550px" alt="" width={1096} height={593} />
            </div>
            {failed ? (
              <div className="br-note" role="alert">
                <Info size={21} />
                <span>{t("មិនអាចផ្ទុកតំណចុះឈ្មោះបានទេ។", "Unable to load the registration link.")}</span>
                <button className="outline" onClick={retry}>
                  <RefreshCw size={16} />
                  {t("សាកម្តងទៀត", "Retry")}
                </button>
              </div>
            ) : (
              <p className="br-note">
                <Info size={21} />
                <span>
                  {data && !link
                    ? t("តំណចុះឈ្មោះនឹងមាននៅទីនេះឆាប់ៗនេះ។", "The registration link will be available here soon.")
                    : t(BRAND + " អាចទទួលបានកម្រៃជើងសា ប្រសិនបើអ្នកចុះឈ្មោះតាមតំណនេះ។", BRAND + " may receive a commission if you register through this link.")}
                </span>
              </p>
            )}
          </article>
          <GettingStarted item={main} ready={!!data} t={t} />
          <div className="br-bar">
            <p>
              <Info size={22} />
              {t("សូមពិនិត្យលក្ខខណ្ឌ ថ្លៃសេវា និងហានិភ័យរបស់ Broker មុនពេលចុះឈ្មោះ។", "Review the broker’s terms, fees and risks before registering.")}
            </p>
            {site && (
              <a href={site} target="_blank" rel="noopener noreferrer nofollow">
                <ExternalLink size={21} />
                {t("ចូលមើលគេហទំព័រ Broker", "Visit broker website")}
                <NewTab t={t} />
              </a>
            )}
          </div>
          {data?.hasPersonalLinks && !visitorView && (
            <button className="br-owner" onClick={() => setPersonal(true)}>
              <LockKeyhole size={15} />
              {t("តំណផ្ទាល់ខ្លួន", "My private links")}
            </button>
          )}
        </div>
        {manage && managing && !editing && !confirm && (
          <Modal title={t("គ្រប់គ្រង Broker", "Manage broker")} close={closeList}>
            {cards.length ? (
              <ul className="br-list">{cards.map(controls)}</ul>
            ) : (
              <p>{t("បន្ថែម Lirunex និងតំណចុះឈ្មោះរបស់អ្នក។ អ្នកអាចរក្សាទុកជាព្រាង រួចផ្សាយនៅពេលរួចរាល់។", "Add Lirunex and your registration link. Save a draft or publish it when you’re ready.")}</p>
            )}
            {notice && (
              <div className="br-saved" role="status">
                <Check size={17} />
                {notice}
              </div>
            )}
            {!cards.length && (
              <button className="primary" onClick={() => setEditing({ ...blankBroker(), name: "Lirunex", url: LIRUNEX_URL })}>
                <Plus size={19} />
                {addLabel}
              </button>
            )}
          </Modal>
        )}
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
                  <div className="br-sample">
                    <Profile item={editing} t={t}>
                      <span className="primary">
                        {t("បង្កើតគណនី", "Create account")}
                        <ExternalLink size={18} />
                      </span>
                    </Profile>
                  </div>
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
