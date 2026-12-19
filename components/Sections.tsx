"use client";
import {
  BookOpen,
  Building2,
  CalendarDays,
  Check,
  CircleCheck,
  Copy,
  ExternalLink,
  Info,
  Landmark,
  Newspaper,
  Play,
  Plus,
  RefreshCw,
  Search,
  SquarePen,
  Trash2,
  Video,
} from "lucide-react";
import { useEffect, useState } from "react";
import { khDate, load, save, youtubeId, type Session } from "@/lib/data";
import type { ChartTheme } from "@/lib/themes";
import Calendar, { type Entry } from "./Calendar";
import EconCalendar from "./EconCalendar";
import Lessons from "./Lessons";
import { Modal, type T } from "./ui";

const BANKS = ["Federal Reserve", "ECB"];
type NewsItem = { source: string; title: string; url: string; at: number };

/** Federal Reserve and ECB press releases, fetched on the server and refreshed every five minutes. */
function CentralBanks({ t }: { t: T }) {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [at, setAt] = useState(0);
  const [busy, setBusy] = useState(true);
  const [again, setAgain] = useState(0);
  useEffect(() => {
    let dead = false;
    async function get() {
      setBusy(true);
      try {
        const r = await fetch("/api/market-news", { cache: "no-store" });
        if (!r.ok) throw Error();
        const j = await r.json();
        if (!dead) {
          setItems(j.items);
          setAt(j.at);
        }
      } catch {
        if (!dead) setAt(0);
      } finally {
        if (!dead) setBusy(false);
      }
    }
    get();
    const id = setInterval(get, 3e5);
    return () => {
      dead = true;
      clearInterval(id);
    };
  }, [again]);
  const missing = BANKS.filter((b) => !items.some((i) => i.source === b));
  return (
    <section className="newsfeed">
      <div className="sectionbar">
        <h2>{t("ព័ត៌មានធនាគារកណ្ដាល", "Central bank releases")}</h2>
        <div className="grow" />
        {!!at && !!items.length && <small>{new Date(at).toLocaleTimeString("en-GB", { timeZone: "Asia/Phnom_Penh" })} UTC+7</small>}
        <button className="ic" disabled={busy} title="Refresh" onClick={() => setAgain((n) => n + 1)}>
          <RefreshCw />
        </button>
      </div>
      <div className="sourcelinks">
        <a href="https://www.federalreserve.gov/newsevents/pressreleases.htm" target="_blank" rel="noopener noreferrer">
          <img alt="" src="/flags/us.svg" />
          Federal Reserve
        </a>
        <a href="https://www.ecb.europa.eu/press/pr/html/index.en.html" target="_blank" rel="noopener noreferrer">
          <img alt="" src="/flags/eu.svg" />
          European Central Bank
        </a>
      </div>
      {busy && <p className="muted">{t("កំពុងផ្ទុកព័ត៌មាន…", "Fetching releases…")}</p>}
      {!busy && (!at || missing.length > 0) && (
        <small>
          {(missing.length ? missing : BANKS).join(" · ")} —{" "}
          {t("មិនអាចទាញព័ត៌មានថ្មីបាន។ អ្នកអាចបើកប្រភពផ្ទាល់ខាងលើ។", "Feed unavailable. Open the original releases above.")}
        </small>
      )}
      {items.slice(0, 12).map((i) => (
        <a key={i.url} className="headlink" href={i.url} target="_blank" rel="noopener noreferrer">
          <small>
            {i.source} · {khDate(i.at)}
          </small>
          <span>{i.title}</span>
        </a>
      ))}
    </section>
  );
}

/** TradingView "Latest stories" timeline widget. */
function Stories({ t, theme }: { t: T; theme: ChartTheme }) {
  const config = {
    feedMode: "all_symbols",
    colorTheme: theme.dark ? "dark" : "light",
    displayMode: "regular",
    isTransparent: false,
    width: "100%",
    height: "100%",
    locale: "en",
    utm_source: location.hostname,
    utm_medium: "widget_new",
    utm_campaign: "timeline",
  };
  return (
    <section className="stories">
      <div className="sectionbar">
        <h2>{t("ព័ត៌មានថ្មីៗ", "Latest stories")}</h2>
        <div className="grow" />
        <a className="marketfilter" href="https://www.tradingview.com/markets/currencies/news/" target="_blank" rel="noopener noreferrer">
          Forex
        </a>
        <a className="marketfilter" href="https://www.tradingview.com/symbols/XAUUSD/news/" target="_blank" rel="noopener noreferrer">
          XAUUSD
        </a>
      </div>
      <iframe
        key={String(theme.dark)}
        title="TradingView Market News"
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="origin"
        src={"https://www.tradingview-widget.com/embed-widget/timeline/?locale=en#" + encodeURIComponent(JSON.stringify(config))}
      />
      <a href="https://www.tradingview.com/news/top-providers/tradingview/" rel="noopener nofollow" target="_blank" className="tvlink">
        Top stories by TradingView
      </a>
    </section>
  );
}

/** Lessons, News, P&L Calendar and (legacy) private broker links. */
export default function Sections({
  route,
  tab,
  t,
  session,
  connect,
  theme,
  heading,
}: {
  route: string;
  tab: number;
  t: T;
  session: Session | null;
  connect: () => void;
  theme: ChartTheme;
  heading: string;
}) {
  const kind = ["", "lesson", "news", "trade", "broker"][tab];
  const [entries, setEntries] = useState<Entry[]>([]);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [deleting, setDeleting] = useState<Entry | null>(null);
  const [playing, setPlaying] = useState<Entry | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [guest, setGuest] = useState(false);
  const signIn = "/signin-with-chatgpt?return_to=" + encodeURIComponent("/#" + route);
  const [copied, setCopied] = useState("");
  const [introDone, setIntroDone] = useState(false);
  // News opens on the economic calendar; stories and community posts are the second view.
  const [newsView, setNewsView] = useState<"calendar" | "stories">("calendar");
  const NewsTabs = () => (
    <div className="sectionbar">
      <div className="mode">
        <button className={newsView === "calendar" ? "chosen" : ""} onClick={() => setNewsView("calendar")}>
          <CalendarDays size={16} />
          {t("ប្រតិទិនសេដ្ឋកិច្ច", "Economic Calendar")}
        </button>
        <button className={newsView === "stories" ? "chosen" : ""} onClick={() => setNewsView("stories")}>
          <Newspaper size={16} />
          {t("ព័ត៌មាន និងសហគមន៍", "Stories & community")}
        </button>
      </div>
      <div className="grow" />
      <a className="outline ff" href="https://www.forexfactory.com/calendar" target="_blank" rel="noopener noreferrer">
        <ExternalLink size={16} />
        {t("បើក Forex Factory", "Open Forex Factory")}
      </a>
    </div>
  );
  const addLabel: Record<string, string> = {
    lesson: t("បន្ថែមមេរៀន", "Add lesson"),
    news: t("បន្ថែមព័ត៌មាន", "Add news"),
    trade: t("បន្ថែម P&L", "Add P&L"),
    broker: t("បន្ថែម Broker", "Add broker"),
  };
  const intro: Record<string, string> = {
    lesson: t("មើលវីដេអូ ហើយសម្គាល់មេរៀនដែលបានរៀនចប់។", "Play lessons and mark them complete as you learn."),
    news: t("ព័ត៌មានពីសហគមន៍ និងសេចក្ដីប្រកាសរបស់ធនាគារកណ្ដាល។", "Community posts and central bank announcements."),
    broker: t("ដាក់ព័ត៌មាន Broker និងតំណចុះឈ្មោះរបស់អ្នកនៅទីនេះ។", "Manage broker profiles and your referral links."),
    trade: "",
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
    setQuery("");
  }, [tab]);

  const close = () => {
    if (busy) return;
    setEditing(null);
    setDeleting(null);
    setPlaying(null);
    setError("");
  };
  const mine = entries.filter((e) => e.kind === kind);
  const shown = (kind === "lesson" ? [...mine, introLesson] : mine).filter((e) =>
    (e.title + " " + e.body).toLowerCase().includes(query.toLowerCase().trim()),
  );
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
    e.id !== "intro" && (
      <div className="actions">
        <button title="Edit" className="ic" onClick={() => setEditing(e)}>
          <SquarePen />
        </button>
        <button title="Delete" className="ic" onClick={() => setDeleting(e)}>
          <Trash2 />
        </button>
      </div>
    );
  const emptyIcon = kind === "broker" ? <Landmark /> : kind === "news" ? <Newspaper /> : <BookOpen />;

  return (
    <div key={tab} className="scrollpage">
      <div className="inner">
        <h1>{heading}</h1>
        {guest && (
          <div className="signin">
            <Info size={19} />
            <span>{t("ចូលគណនីដើម្បីមើល និងរក្សាទុកកំណត់ត្រាផ្ទាល់ខ្លួន។", "Sign in to view and save your personal entries.")}</span>
            <a href={signIn} target="_top">
              {t("ចូលជាមួយ ChatGPT", "Sign in with ChatGPT")}
            </a>
          </div>
        )}
        {failed && <div className="warning">{t("មិនអាចផ្ទុកកំណត់ត្រាបាន។ សូមព្យាយាមម្ដងទៀត។", "Unable to load entries. Please try again.")}</div>}
        {kind === "lesson" ? (
          <Lessons t={t} legacy={mine} intro={introLesson} playLegacy={setPlaying} editLegacy={setEditing} deleteLegacy={setDeleting} />
        ) : kind === "trade" ? (
          <Calendar t={t} session={session} items={mine} add={create} edit={setEditing} remove={setDeleting} connect={connect} />
        ) : kind === "news" && newsView === "calendar" ? (
          <>
            <NewsTabs />
            <EconCalendar t={t} />
          </>
        ) : (
          <>
            {kind === "news" && <NewsTabs />}
            <div className="sectionbar">
              <p>{intro[kind]}</p>
              <div className="grow" />
              <button className="primary" onClick={() => create()}>
                <Plus size={18} />
                {addLabel[kind]}
              </button>
            </div>
            {kind === "lesson" && (
              <div className="learnbar">
                <div className="finder">
                  <Search size={18} />
                  <input placeholder={t("ស្វែងរកមេរៀន…", "Search lessons…")} type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
                </div>
                <span>
                  <CircleCheck size={17} /> {[...mine, introLesson].filter((e) => e.done).length} / {mine.length + 1} {t("បានរៀនចប់", "completed")}
                </span>
              </div>
            )}
            {kind === "news" && (
              <div className="newscols">
                <Stories t={t} theme={theme} />
                <CentralBanks t={t} />
              </div>
            )}
            {kind === "news" && (
              <h2 className="community">
                <Newspaper size={20} />
                Angkor Trading Community
              </h2>
            )}
            {!shown.length && !loading && (
              <section className="empty">
                {emptyIcon}
                <h2>
                  {kind === "broker"
                    ? t("មិនទាន់មានតំណចុះឈ្មោះ", "No referral links yet")
                    : kind === "news"
                      ? t("មិនទាន់មានព័ត៌មានពីសហគមន៍", "No community posts yet")
                      : t("រកមិនឃើញមេរៀន", "No matching lessons")}
                </h2>
                <span className="muted">
                  {kind === "news"
                    ? t("ប្រើប៊ូតុងខាងលើដើម្បីបង្ហោះដំណឹង។", "Use Add news above to write your first update.")
                    : kind === "broker"
                      ? t("ចុច «បន្ថែម Broker» ហើយបញ្ចូលឈ្មោះ និង Referral URL។", "Choose Add broker and enter a name and referral URL.")
                      : ""}
                </span>
              </section>
            )}
            <div className={"cards " + kind}>
              {shown.map((e) => (
                <article key={e.id}>
                  {kind === "lesson" && (
                    <button className={"thumb " + (e.id === "intro" ? "intro" : "")} aria-label={"Play " + e.title} onClick={() => setPlaying(e)}>
                      {e.id === "intro" ? (
                        <img alt="" src="/lesson.svg" />
                      ) : (
                        <img
                          alt=""
                          loading="lazy"
                          src={"https://i.ytimg.com/vi/" + youtubeId(e.url) + "/hqdefault.jpg"}
                          onError={(ev) => (ev.currentTarget.style.display = "none")}
                        />
                      )}
                      <span className="play">
                        <Play fill="currentColor" size={22} />
                      </span>
                      {e.done && (
                        <b>
                          <Check size={14} />
                          {t("រៀនចប់", "Completed")}
                        </b>
                      )}
                    </button>
                  )}
                  <div className="cardpad">
                    {kind === "news" && <small>{khDate(e.created)}</small>}
                    {kind === "broker" && (
                      <div className="brokericon">
                        <Building2 />
                      </div>
                    )}
                    <h3>{e.title}</h3>
                    <p>{e.body}</p>
                    {kind === "broker" && <small>{new URL(e.url).hostname}</small>}
                    <div className="cardfoot">
                      {kind === "lesson" ? (
                        <button className="gold" onClick={() => setPlaying(e)}>
                          <Video size={17} />
                          {t("មើលមេរៀន", "Play lesson")}
                        </button>
                      ) : e.url ? (
                        <a className={kind === "broker" ? "primary" : "gold"} href={e.url} rel="noopener noreferrer sponsored" target="_blank">
                          {kind === "broker" ? t("ចុះឈ្មោះ", "Register") : t("ប្រភពព័ត៌មាន", "Open source")}
                        </a>
                      ) : null}
                      {kind === "broker" && (
                        <button
                          className="ic"
                          title="Copy referral link"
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
                      )}
                      <div className="grow" />
                      {actions(e)}
                    </div>
                  </div>
                </article>
              ))}
            </div>
            {kind === "broker" && (
              <div className="footnote">
                <Info size={18} />
                <span>
                  {t(
                    "ការជួញដូរ Forex និង CFD មានហានិភ័យខាតបង់។ សូមផ្ទៀងផ្ទាត់អាជ្ញាបណ្ណ និងលក្ខខណ្ឌរបស់ Broker មុនចុះឈ្មោះ។ សហគមន៍អាចទទួលបានកម្រៃពីតំណណែនាំ។",
                    "Forex and CFD trading carries a risk of loss. Verify each broker’s authorization and terms before registering. This community may earn a referral commission.",
                  )}
                </span>
              </div>
            )}
          </>
        )}
        {editing && guest && (
          <Modal title={addLabel[editing.kind]} close={close}>
            <p>{t("សូមចូលគណនីរបស់អ្នក ដើម្បីបន្ថែមកំណត់ត្រា។", "Sign in to add a new entry to your account.")}</p>
            <a className="primary" href={signIn} target="_top">
              {t("ចូលជាមួយ ChatGPT", "Sign in with ChatGPT")}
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
              <button className="primary" disabled={busy}>
                {busy ? "…" : t("រក្សាទុក", "Save")}
              </button>
            </form>
          </Modal>
        )}
        {deleting && (
          <Modal title={t("លុបកំណត់ត្រានេះ?", "Delete this entry?")} close={close}>
            <p>{deleting.title}</p>
            {error && <small className="neg">{error}</small>}
            <button disabled={busy} className="primary" onClick={() => store(deleting, true)}>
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
            <button className="primary" disabled={busy} onClick={() => store({ ...playing, done: !playing.done })}>
              {playing.done ? t("សម្គាល់ថាមិនទាន់ចប់", "Mark incomplete") : t("សម្គាល់ថារៀនចប់", "Mark complete")}
            </button>
          </Modal>
        )}
      </div>
    </div>
  );
}
