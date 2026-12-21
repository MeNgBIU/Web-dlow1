"use client";
import { Building2, Check, Copy, Info, Landmark, Plus, SquarePen, Trash2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { load, save, youtubeId, type Person, type Route, type Session } from "@/lib/data";
import type { EconEvent } from "@/lib/newsView";
import type { ChartTheme } from "@/lib/themes";
import type { Entry } from "./Calendar";
import Dashboard from "./Dashboard";
import { Waiting } from "./Parts";
import { Modal, Spinner, type T } from "./ui";

const placeholder = () => <Waiting t={(km) => km} rows={4} />;
const Calendar = dynamic(() => import("./Calendar"), { ssr: false, loading: placeholder });
const EconCalendar = dynamic(() => import("./EconCalendar"), { ssr: false, loading: placeholder });
const Lessons = dynamic(() => import("./Lessons"), { ssr: false, loading: placeholder });
const News = dynamic(() => import("./News"), { ssr: false, loading: placeholder });

const KINDS: Partial<Record<Route, string>> = { lessons: "lesson", news: "news", calendar: "trade", history: "trade", analytics: "trade", brokers: "broker" };

/** Dashboard, Lessons, News, Economic calendar, P&L pages and (legacy) private broker links. */
export default function Sections({
  route,
  detail,
  t,
  session,
  person,
  checked,
  setSession,
  connect,
  theme,
  symbols,
  select,
}: {
  route: Route;
  detail: string;
  t: T;
  session: Session | null;
  person: Person | null;
  checked: boolean;
  setSession: (s: Session) => void;
  connect: (manage?: boolean) => void;
  theme: ChartTheme;
  symbols: string[];
  select: (s: string) => void;
}) {
  const kind = KINDS[route] || "";
  const [entries, setEntries] = useState<Entry[]>([]);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [deleting, setDeleting] = useState<Entry | null>(null);
  const [playing, setPlaying] = useState<Entry | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [guest, setGuest] = useState(false);
  const signIn = "/signin-with-chatgpt?return_to=" + encodeURIComponent("/#" + route);
  const [copied, setCopied] = useState("");
  const [introDone, setIntroDone] = useState(false);
  const [event, setEvent] = useState<EconEvent | null>(null); // the event chosen on the dashboard or the News page
  const openCalendar = (e?: EconEvent) => {
    setEvent(e ?? null);
    location.hash = "economy";
  };
  const addLabel: Record<string, string> = {
    lesson: t("បន្ថែមមេរៀន", "Add lesson"),
    news: t("បន្ថែមព័ត៌មាន", "Add news"),
    trade: t("បន្ថែម P&L", "Add P&L"),
    broker: t("បន្ថែម Broker", "Add broker"),
  };
  const introLesson: Entry = {
    kind: "lesson",
    id: "intro",
    title: t("របៀបអានទៀនតម្លៃ", "How to read a candlestick"),
    body: t("ស្វែងយល់ពី Open, High, Low និង Close តាមឧទាហរណ៍ទៀនពីរ។", "Read the open, high, low and close of two example candles."),
    url: "",
    done: introDone,
  };

  useEffect(() => {
    setIntroDone(load("lesson-intro", false));
    const ctl = new AbortController();
    fetch("/api/entries", { cache: "no-store", signal: ctl.signal })
      .then(async (r) => {
        if (r.status === 401) {
          setGuest(true);
          return;
        }
        if (!r.ok) throw Error();
        setEntries(await r.json());
      })
      .catch(() => {
        if (!ctl.signal.aborted) setFailed(true);
      })
      .finally(() => setLoading(false));
    return () => ctl.abort();
  }, []);
  useEffect(() => {
    setEditing(null);
    setDeleting(null);
    setPlaying(null);
    setError("");
    if (route !== "economy") setEvent(null);
  }, [route]);

  const close = () => {
    if (busy) return;
    setEditing(null);
    setDeleting(null);
    setPlaying(null);
    setError("");
  };
  const mine = entries.filter((e) => e.kind === kind);
  const create = (date?: string, currency?: string) =>
    setEditing({ id: crypto.randomUUID(), kind, title: kind === "trade" ? "XAUUSD" : "", body: "", url: "", date, currency });

  async function store(entry: Entry, remove = false) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (entry.id === "intro") {
        save("lesson-intro", !!entry.done);
        setIntroDone(!!entry.done);
      } else {
        const r = await fetch("/api/entries", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Angkor": "editor" },
          body: JSON.stringify(remove ? { remove: true, id: entry.id } : entry),
        });
        if (!r.ok) throw Error(String(r.status));
        const saved = await r.json();
        setEntries((list) =>
          (remove ? list.filter((e) => e.id !== entry.id) : [saved, ...list.filter((e) => e.id !== entry.id)]).sort(
            (a, b) => (b.created || 0) - (a.created || 0),
          ),
        );
      }
      setPlaying(null);
      setEditing(null);
      setDeleting(null);
    } catch (e) {
      setError(
        String(e).includes("400")
          ? t("សូមពិនិត្យព័ត៌មាន និងតំណម្តងទៀត។", "Check the fields and link.")
          : t("រក្សាទុកមិនបាន។ សូមពិនិត្យការភ្ជាប់ ហើយសាកម្ដងទៀត។", "Could not save. Check your connection and try again."),
      );
    } finally {
      setBusy(false);
    }
  }
  const actions = (e: Entry) =>
(
    <div className="actions">
      <button title={t("កែប្រែ", "Edit")} className="ic" onClick={() => setEditing(e)}>
        <SquarePen />
      </button>
      <button title={t("លុប", "Delete")} className="ic" onClick={() => setDeleting(e)}>
        <Trash2 />
      </button>
    </div>
  );
  return (
    <div key={kind || route} className="scrollpage">
      <div className="inner">
        {guest && (kind === "trade" || kind === "broker") && (
          <div className="signin">
            <Info size={19} />
            <span>{t("ចូលគណនីដើម្បីមើល និងរក្សាទុកកំណត់ត្រាផ្ទាល់ខ្លួន។", "Sign in to view and save your personal entries.")}</span>
            <a href={signIn} target="_top">
              {t("ចូល ឬបង្កើតគណនី", "Sign in or create an account")}
            </a>
          </div>
        )}
        {failed && kind && <div className="warning">{t("មិនអាចផ្ទុកកំណត់ត្រាបាន។ សូមព្យាយាមម្ដងទៀត។", "Unable to load entries. Please try again.")}</div>}
        {route === "dashboard" ? (
          <Dashboard t={t} person={person} linked={!!session} checked={checked} connect={() => connect()} openCalendar={openCalendar} symbols={symbols} select={select} />
        ) : route === "economy" ? (
          <EconCalendar t={t} start={event} />
        ) : kind === "lesson" ? (
          <Lessons t={t} open={detail} legacy={mine} intro={introLesson} playLegacy={setPlaying} editLegacy={setEditing} deleteLegacy={setDeleting} />
        ) : kind === "trade" ? (
          <Calendar
            t={t}
            part={route === "history" || route === "analytics" ? route : "calendar"}
            openDate={route === "calendar" ? detail : ""}
            session={session}
            setSession={setSession}
            items={mine}
            add={create}
            edit={setEditing}
            remove={setDeleting}
            connect={connect}
          />
        ) : kind === "news" ? (
          <News t={t} theme={theme} posts={mine} create={() => create()} edit={setEditing} remove={setDeleting} openCalendar={openCalendar} />
        ) : (
          <>
            <div className="sectionbar">
              <p>{t("ដាក់ព័ត៌មាន Broker និងតំណចុះឈ្មោះរបស់អ្នកនៅទីនេះ។", "Manage broker profiles and your referral links.")}</p>
              <div className="grow" />
              <button className="primary" onClick={() => create()}>
                <Plus size={18} />
                {addLabel[kind]}
              </button>
            </div>
            {!mine.length && !loading && (
              <section className="empty">
                <Landmark />
                <h2>{t("មិនទាន់មានតំណចុះឈ្មោះ", "No referral links yet")}</h2>
                <span className="muted">{t("ចុច «បន្ថែម Broker» ហើយបញ្ចូលឈ្មោះ និង Referral URL។", "Choose Add broker and enter a name and referral URL.")}</span>
              </section>
            )}
            <div className="cards broker">
              {mine.map((e) => (
                <article key={e.id}>
                  <div className="cardpad">
                    <div className="brokericon">
                      <Building2 />
                    </div>
                    <h3>{e.title}</h3>
                    <p>{e.body}</p>
                    <small>{new URL(e.url).hostname}</small>
                    <div className="cardfoot">
                      <a className="primary" href={e.url} rel="noopener noreferrer sponsored" target="_blank">
                        {t("ចុះឈ្មោះ", "Register")}
                      </a>
                      <button
                        className="ic"
                        title={t("ចម្លងតំណ", "Copy referral link")}
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(e.url);
                            setCopied(e.id);
                            setTimeout(() => setCopied(""), 2e3);
                          } catch {
                            setEditing(e);
                          }
                        }}
                      >
                        {copied === e.id ? <Check /> : <Copy />}
                      </button>
                      <div className="grow" />
                      {actions(e)}
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <div className="footnote">
              <Info size={18} />
              <span>
                {t(
                  "ការជួញដូរ Forex និង CFD មានហានិភ័យខាតបង់។ សូមផ្ទៀងផ្ទាត់អាជ្ញាបណ្ណ និងលក្ខខណ្ឌរបស់ Broker មុនចុះឈ្មោះ។ សហគមន៍អាចទទួលបានកម្រៃពីតំណណែនាំ។",
                  "Forex and CFD trading carries a risk of loss. Verify each broker’s authorization and terms before registering. This community may earn a referral commission.",
                )}
              </span>
            </div>
          </>
        )}
        {editing && guest && (
          <Modal title={addLabel[editing.kind]} close={close}>
            <p>{t("សូមចូលគណនីរបស់អ្នក ដើម្បីបន្ថែមកំណត់ត្រា។", "Sign in to add a new entry to your account.")}</p>
            <a className="primary" href={signIn} target="_top">
              {t("ចូល ឬបង្កើតគណនី", "Sign in or create an account")}
            </a>
          </Modal>
        )}
        {editing && !guest && (
          <Modal title={editing.created ? t("កែប្រែ", "Edit entry") : addLabel[editing.kind]} close={close}>
            <form
              onSubmit={(ev) => {
                ev.preventDefault();
                const f = new FormData(ev.currentTarget);
                const v = (k: string) => String(f.get(k) || "").trim();
                const next: Entry = { ...editing, title: v("title"), body: v("body"), url: v("url") };
                if (!next.title) return setError(t("សូមបំពេញឈ្មោះ។", "Enter a title."));
                if (editing.kind === "trade") {
                  next.date = v("date");
                  next.amount = Number(v("amount"));
                }
                if (editing.kind === "lesson" && !youtubeId(next.url))
                  return setError(t("សូមបញ្ចូលតំណ YouTube ត្រឹមត្រូវ។", "Enter a valid YouTube video URL."));
                if (next.url && !next.url.startsWith("https://")) return setError(t("សូមប្រើតំណ HTTPS។", "Use an HTTPS link."));
                store(next);
              }}
            >
              <label className="field">
                {editing.kind === "trade" ? "Symbol" : editing.kind === "broker" ? t("ឈ្មោះ Broker", "Broker name") : t("ចំណងជើង", "Title")}
                <input required autoFocus maxLength={160} name="title" defaultValue={editing.title} />
              </label>
              {editing.kind === "trade" ? (
                <>
                  <label className="field">
                    {t("កាលបរិច្ឆេទ", "Date")}
                    <input type="date" required name="date" defaultValue={editing.date} />
                  </label>
                  <label className="field">
                    {t("ចំណេញខាតសុទ្ធ", "Net P&L")} ({editing.currency})
                    <input
                      type="number"
                      required
                      name="amount"
                      step="0.01"
                      min="-10000000000"
                      max="10000000000"
                      placeholder="0.00"
                      defaultValue={editing.amount}
                    />
                  </label>
                </>
              ) : (
                <label className="field">
                  {editing.kind === "lesson" ? "YouTube URL" : editing.kind === "broker" ? "Referral URL" : t("តំណប្រភព (បើមាន)", "Source URL (optional)")}
                  <input type="url" required={editing.kind !== "news"} name="url" maxLength={2048} defaultValue={editing.url} placeholder="https://…" />
                </label>
              )}
              <label className="field">
                {editing.kind === "trade"
                  ? t("កំណត់ចំណាំ", "Notes")
                  : editing.kind === "news"
                    ? t("ខ្លឹមសារព័ត៌មាន", "News post")
                    : t("សេចក្ដីពិពណ៌នា", "Description")}
                <textarea maxLength={5e3} required={editing.kind === "news"} rows={3} name="body" defaultValue={editing.body} />
              </label>
              {editing.kind === "lesson" && (
                <small>
                  {t(
                    "ប្រើវីដេអូ YouTube ដែលអនុញ្ញាតឱ្យបង្កប់។ អ្នកមានតំណអាចមើលវីដេអូ Unlisted បាន។",
                    "Use a YouTube video that allows embedding. Anyone with an unlisted link can view it.",
                  )}
                </small>
              )}
              {error && <small className="neg">{error}</small>}
              <button className="primary" disabled={busy} aria-busy={busy}>
                {busy && <Spinner />}
                {busy ? t("កំពុងរក្សាទុក…", "Saving…") : t("រក្សាទុក", "Save")}
              </button>
            </form>
          </Modal>
        )}
        {deleting && (
          <Modal title={t("លុបកំណត់ត្រានេះ?", "Delete this entry?")} close={close}>
            <p>{deleting.title}</p>
            {error && <small className="neg">{error}</small>}
            <button disabled={busy} aria-busy={busy} className="primary" onClick={() => store(deleting, true)}>
              {busy && <Spinner />}
              {t("បញ្ជាក់ការលុប", "Confirm delete")}
            </button>
          </Modal>
        )}
        {playing && (
          <Modal title={playing.title} close={close} wide>
            {playing.id === "intro" ? (
              <video src="/candles.mp4" className="video" playsInline autoPlay controls muted />
            ) : (
              <iframe
                className="video"
                title={playing.title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                src={"https://www.youtube-nocookie.com/embed/" + youtubeId(playing.url) + "?autoplay=1"}
              />
            )}
            <p>{playing.body}</p>
            {playing.url && (
              <a href={playing.url} target="_blank" rel="noopener noreferrer">
                {t("បើកក្នុង YouTube", "Watch on YouTube")}
              </a>
            )}
            {error && <small className="neg">{error}</small>}
            <button className="primary" disabled={busy} aria-busy={busy} onClick={() => store({ ...playing, done: !playing.done })}>
              {busy && <Spinner />}
              {playing.done ? t("សម្គាល់ថាមិនទាន់ចប់", "Mark incomplete") : t("សម្គាល់ថារៀនចប់", "Mark complete")}
            </button>
          </Modal>
        )}
      </div>
    </div>
  );
}
