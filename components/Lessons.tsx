"use client";
// The Academy: "#lessons" is the library, "#lessons/<id>" one lesson, "#lessons/my" what the signed-in person has learned.
// Everybody sees published lessons. The server decides who is an administrator and refuses everyone else's changes.
import { ArrowLeft, BookOpen, CirclePlay, Eye, EyeOff, Play, Plus, Search, SearchX, SquarePen, Tags, Trash2, TriangleAlert, Video } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { featuredOf, findLessons, INTRO, isPublished, learned, watched, type Academy, type Lesson, type Progress } from "@/lib/academy";
import { load, save, youtubeId } from "@/lib/data";
import type { Entry } from "./Calendar";
import { categoryOf, Featured, Invite, LessonCard, LessonsWaiting, Nothing, ProgressCard, Retry, titleOf } from "./LessonParts";
import LessonWatch from "./LessonWatch";
import { Modal, Spinner, type T } from "./ui";

const LessonEditor = dynamic(() => import("./LessonEditor"), { ssr: false });
const Categories = dynamic(() => import("./LessonEditor").then((m) => m.Categories), { ssr: false });
const EDIT = { "Content-Type": "application/json", "X-Angkor": "lesson-editor" };

export default function Lessons({
  t,
  open,
  legacy,
  legacyFailed,
  playLegacy,
  editLegacy,
  deleteLegacy,
}: {
  t: T;
  open: string; // the part of the address after "#lessons/"
  legacy: Entry[]; // YouTube links a person saved for themself before lessons were shared
  legacyFailed: boolean;
  playLegacy: (e: Entry) => void;
  editLegacy: (e: Entry) => void;
  deleteLegacy: (e: Entry) => void;
}) {
  const [data, setData] = useState<Academy | null>(null);
  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [editing, setEditing] = useState<Lesson | "new" | null>(null);
  const [sorting, setSorting] = useState(false); // the categories dialog
  const [deleting, setDeleting] = useState<Lesson | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const page = useRef<HTMLDivElement>(null);
  const listTop = useRef(0);

  async function refresh() {
    setAsking(true);
    try {
      const r = await fetch("/api/lessons", { cache: "no-store" });
      if (!r.ok) throw Error(String(r.status));
      const j: Academy = await r.json();
      // A guest's place in a video stays in this browser. Completed lessons belong to an account only.
      if (!j.signedIn) j.progress = Object.fromEntries(Object.entries(load<Progress>("lesson-progress", {})).map(([id, p]) => [id, { position: Number(p?.position) || 0, completed: false }]));
      setData(j);
      setFailed(false);
    } catch {
      setFailed(true); // what was received before stays on the screen
    } finally {
      setAsking(false);
    }
  }
  useEffect(() => void refresh(), []);

  // A lesson opens at its top; going back returns to the same place of the list.
  const before = useRef(open);
  useLayoutEffect(() => {
    const box = page.current?.closest(".scrollpage");
    if (!box || before.current === open) return;
    before.current = open;
    box.scrollTo({ top: open ? 0 : listTop.current, behavior: "instant" }); // the page itself scrolls smoothly
  }, [open]);
  const leaveList = (e: React.MouseEvent) => {
    if (!open && (e.target as Element).closest('a[href^="#lessons/"]')) listTop.current = page.current?.closest(".scrollpage")?.scrollTop ?? 0;
  };

  const remember = (id: string, p: Progress[string]) => setData((d) => d && { ...d, progress: { ...d.progress, [id]: p } });
  const post = (body: object) =>
    fetch("/api/lessons/progress", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", "X-Angkor": "editor" }, body: JSON.stringify(body) });
  function keep(id: string, position: number) {
    if (!data) return;
    remember(id, { position, completed: !!data.progress[id]?.completed });
    if (data.signedIn) return void post({ id, position }).catch(() => {});
    const mine = load<Progress>("lesson-progress", {});
    save("lesson-progress", { ...mine, [id]: { position, completed: !!mine[id]?.completed } });
  }
  async function complete(id: string, on: boolean, position: number) {
    try {
      const r = await post({ id, position, completed: on });
      if (!r.ok) return r.status === 401 ? "signin" : "failed";
      const j = await r.json();
      remember(id, { position: j.position, completed: j.completed });
      return "";
    } catch {
      return "failed";
    }
  }
  async function act(l: Lesson, action: "publish" | "unpublish" | "delete") {
    if (busy) return;
    setBusy(l.id);
    setError("");
    try {
      const r = await fetch("/api/lessons", { method: "POST", headers: EDIT, body: JSON.stringify({ action, id: l.id }) });
      if (!r.ok) throw Error();
      await refresh();
      setDeleting(null);
    } catch {
      setError(t("ការផ្លាស់ប្ដូរមិនបានរក្សាទុកទេ។ សូមសាកម្ដងទៀត។", "The change was not saved. Please try again."));
    } finally {
      setBusy("");
    }
  }

  const { lessons = [], categories = [], progress = {}, signedIn = false, canManage = false } = data ?? {};
  const filter = categories.some((c) => c.name === category) ? category : "";
  const found = findLessons(lessons, categories, query, filter);
  const featured = featuredOf(lessons);
  const lesson = open && open !== "my" ? lessons.find((l) => l.id === (open === "intro" ? INTRO : open)) : undefined;

  const manage = (l: Lesson) =>
    canManage && (
      <div className="lnadmin">
        <span className={"lnstate " + l.status}>{l.status === "published" ? t("បានផ្សាយ", "Published") : t("សេចក្ដីព្រាង", "Draft")}</span>
        <a className="ic" href={"#lessons/" + l.id} title={t("មើលសាកល្បង", "Preview")} aria-label={t("មើលសាកល្បង", "Preview") + ": " + titleOf(t, l)}>
          <CirclePlay />
        </a>
        <button
          className="ic"
          disabled={!!busy || (!l.ready && l.status !== "published")}
          aria-busy={busy === l.id}
          title={l.status === "published" ? t("ឈប់ផ្សាយ", "Unpublish") : l.ready ? t("ផ្សាយ", "Publish") : t("ត្រូវការវីដេអូជាមុនសិន", "Needs a video first")}
          onClick={() => act(l, l.status === "published" ? "unpublish" : "publish")}
        >
          {busy === l.id ? <Spinner /> : l.status === "published" ? <EyeOff /> : <Eye />}
        </button>
        <button className="ic" title={t("កែប្រែ", "Edit")} onClick={() => setEditing(l)}>
          <SquarePen />
        </button>
        <button className="ic" title={t("លុប", "Delete")} onClick={() => (setError(""), setDeleting(l))}>
          <Trash2 />
        </button>
      </div>
    );
  const cards = (list: Lesson[], admin = false) => (
    <div className="lngrid">
      {list.map((l) => (
        <LessonCard key={l.id} t={t} lesson={l} categories={categories} progress={progress} foot={admin && manage(l)} />
      ))}
    </div>
  );
  const back = (
    <a className="lnback" href="#lessons">
      <ArrowLeft size={18} />
      {t("ត្រឡប់ទៅមេរៀន", "Back to Academy")}
    </a>
  );
  const away = (
    <Nothing
      icon={<TriangleAlert />}
      title={t("មិនអាចផ្ទុកមេរៀនបាន", "Lessons could not be loaded")}
      text={t("គេហទំព័រមិនបានឆ្លើយតប។ សូមពិនិត្យការភ្ជាប់ ហើយសាកម្ដងទៀត។", "The website did not answer. Check your connection and try again.")}
    >
      <Retry t={t} again={refresh} />
    </Nothing>
  );

  let view: ReactNode;
  if (!data) view = failed && !asking ? away : <LessonsWaiting t={t} watch={!!open && open !== "my"} />;
  else if (open === "my") view = <MyLearning t={t} back={back} data={data} cards={cards} />;
  else if (open)
    view = (
      <>
        {back}
        {lesson ? (
          <LessonWatch key={lesson.id} t={t} lesson={lesson} lessons={lessons} categories={categories} progress={progress} signedIn={signedIn} keep={keep} complete={complete} />
        ) : (
          <Nothing
            icon={<SearchX />}
            title={t("មេរៀននេះមិនមានទេ", "This lesson is not available")}
            text={t("វាអាចត្រូវបានលុប ឬឈប់ផ្សាយ។", "It may have been removed or is no longer published.")}
          />
        )}
      </>
    );
  else
    view = (
      <>
        <div className={"lntop" + (featured ? "" : " alone")}>
          {featured && <Featured t={t} lesson={featured} progress={progress} />}
          <ProgressCard t={t} lessons={lessons} progress={progress} signedIn={signedIn} />
        </div>
        <section className="lnlibrary" aria-labelledby="lnlibrary">
          <div className="lntools">
            <h2 id="lnlibrary">{t("វីដេអូមេរៀន", "Video lessons")}</h2>
            <div className="finder">
              <Search size={18} />
              <input type="search" placeholder={t("ស្វែងរកមេរៀន…", "Search lessons…")} aria-label={t("ស្វែងរកមេរៀន", "Search lessons")} value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="pills" role="group" aria-label={t("ប្រភេទ", "Category")}>
              {[{ name: "", nameKm: "" }, ...categories].map((c) => (
                <button key={c.name} type="button" aria-pressed={filter === c.name} onClick={() => setCategory(c.name)}>
                  {c.name ? categoryOf(t, c) : t("ទាំងអស់", "All")}
                </button>
              ))}
            </div>
          </div>
          <div key={filter} className="lnfound">
            {found.length ? (
              cards(found, true)
            ) : !lessons.length ? (
              <Nothing icon={<Video />} title={t("មិនទាន់មានមេរៀន", "No lessons yet")} text={t("មេរៀនថ្មីនឹងបង្ហាញនៅទីនេះ ពេលត្រូវបានផ្សាយ។", "New lessons appear here when they are published.")} />
            ) : (
              <Nothing
                icon={<SearchX />}
                title={query.trim() ? t("រកមិនឃើញមេរៀន", "No matching lessons") : t("មិនទាន់មានមេរៀនក្នុងប្រភេទនេះ", "No lessons in this category yet")}
                text={query.trim() ? t("សាកពាក្យផ្សេង ឬប្រភេទផ្សេង។", "Try another word or category.") : undefined}
              >
                <button className="outline" onClick={() => (setQuery(""), setCategory(""))}>
                  {t("បង្ហាញមេរៀនទាំងអស់", "Show all lessons")}
                </button>
              </Nothing>
            )}
          </div>
        </section>
        {legacyFailed && <p className="lnproblem">{t("មិនអាចផ្ទុកតំណ YouTube ផ្ទាល់ខ្លួនរបស់អ្នកបាន។", "Your personal YouTube links could not be loaded.")}</p>}
        {legacy.length > 0 && <Personal t={t} list={legacy} play={playLegacy} edit={editLegacy} remove={deleteLegacy} />}
      </>
    );

  return (
    <div className="lnpage" ref={page} onClickCapture={leaveList}>
      {!open && (
        <div className="lnhello">
          <div>
            <h2>{t("រៀនជួញដូរតាមល្បឿនរបស់អ្នក", "Learn trading at your own pace")}</h2>
            <p>{t("វីដេអូមេរៀនសម្រាប់គ្រប់កម្រិតនៃការរៀនរបស់អ្នក។", "Video lessons for every stage of your learning.")}</p>
          </div>
          {canManage && (
            <div className="lnheadacts">
              <button className="outline" onClick={() => setSorting(true)}>
                <Tags size={17} />
                {t("ប្រភេទ", "Categories")}
              </button>
              <button className="primary" onClick={() => setEditing("new")}>
                <Plus size={18} />
                {t("បន្ថែមមេរៀន", "Add lesson")}
              </button>
            </div>
          )}
        </div>
      )}
      {data && failed && (
        <div className="lnproblem lnstale" role="alert">
          {t("មិនអាចធ្វើបច្ចុប្បន្នភាពបាន។ អ្វីដែលឃើញគឺជាទិន្នន័យចុងក្រោយ។", "Could not refresh. You see what was loaded last.")}
          <Retry t={t} again={refresh} />
        </div>
      )}
      {error && !deleting && (
        <p className="lnproblem" role="alert">
          {error}
        </p>
      )}
      {view}

      {editing && <LessonEditor t={t} lesson={editing === "new" ? null : editing} count={lessons.length} categories={categories} close={() => (setEditing(null), refresh())} />}
      {sorting && <Categories t={t} categories={categories} lessons={lessons} close={() => (setSorting(false), refresh())} />}
      {deleting && (
        <Modal title={t("លុបមេរៀននេះ?", "Delete this lesson?")} close={() => !busy && setDeleting(null)}>
          <p>
            <b>{titleOf(t, deleting)}</b>
          </p>
          <p>
            {t(
              "មេរៀន វីដេអូ និងរូបភាពដែលបានផ្ទុកឡើង ព្រមទាំងវឌ្ឍនភាពរបស់អ្នករៀនលើមេរៀននេះ នឹងត្រូវលុប ហើយមិនអាចយកមកវិញបានទេ។ បើគ្រាន់តែចង់លាក់ សូមប្រើ «ឈប់ផ្សាយ»។",
              "The lesson, its uploaded video and picture, and everyone's progress on it are deleted and cannot be brought back. To hide it only, use Unpublish.",
            )}
          </p>
          {error && <small className="neg">{error}</small>}
          <div className="lnacts">
            <button className="outline" disabled={!!busy} onClick={() => setDeleting(null)}>
              {t("បោះបង់", "Cancel")}
            </button>
            <button className="primary lndanger" disabled={!!busy} aria-busy={!!busy} onClick={() => act(deleting, "delete")}>
              {busy && <Spinner />}
              {t("លុបមេរៀន", "Delete lesson")}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

/** Only what the server has stored for the signed-in person. */
function MyLearning({ t, back, data, cards }: { t: T; back: ReactNode; data: Academy; cards: (l: Lesson[]) => ReactNode }) {
  const { progress, signedIn } = data;
  const lessons = data.lessons.filter(isPublished);
  const { done, total } = learned(lessons, progress);
  const groups: [string, Lesson[]][] = [
    [t("កំពុងរៀន", "Continue watching"), lessons.filter((l) => watched(l, progress) > 0)],
    [t("មិនទាន់ចាប់ផ្ដើម", "Not started"), lessons.filter((l) => !progress[l.id]?.completed && !watched(l, progress))],
    [t("រៀនចប់", "Completed"), lessons.filter((l) => progress[l.id]?.completed)],
  ];
  return (
    <>
      {back}
      <div className="lnhello">
        <div>
          <h2>{t("ការរៀនរបស់ខ្ញុំ", "My learning")}</h2>
          {signedIn && <p>{t(`បានរៀនចប់ ${done} / ${total} មេរៀន`, `${done} of ${total} lessons completed`)}</p>}
        </div>
      </div>
      {!signedIn ? (
        <section className="lnpanel lnempty">
          <BookOpen />
          <Invite t={t} />
        </section>
      ) : (
        groups.map(
          ([name, list]) =>
            list.length > 0 && (
              <section key={name} className="lnlibrary">
                <h3>{name}</h3>
                {cards(list)}
              </section>
            ),
        )
      )}
    </>
  );
}

/** Links of one person, visible to that person only. They are not lessons of the website and count in no figure. */
const Personal = ({ t, list, play, edit, remove }: { t: T; list: Entry[]; play: (e: Entry) => void; edit: (e: Entry) => void; remove: (e: Entry) => void }) => (
  <section className="lnlibrary">
    <h2>{t("តំណ YouTube ផ្ទាល់ខ្លួន (ចាស់)", "Personal YouTube links (earlier)")}</h2>
    <div className="lngrid">
      {list.map((e) => (
        <article key={e.id} className="lncard">
          <span className="lnpic">
            <img alt="" loading="lazy" src={"https://i.ytimg.com/vi/" + youtubeId(e.url) + "/hqdefault.jpg"} onError={(ev) => (ev.currentTarget.style.display = "none")} />
            <span className="lnplay">
              <Play fill="currentColor" size={22} />
            </span>
            {e.done && <span className="lndone">{t("រៀនចប់", "Completed")}</span>}
          </span>
          <div className="lntext">
            <h3>
              <button onClick={() => play(e)}>{e.title}</button>
            </h3>
            {e.body && <p>{e.body}</p>}
          </div>
          <div className="lnadmin">
            <span />
            <button className="ic" title={t("កែប្រែ", "Edit")} onClick={() => edit(e)}>
              <SquarePen />
            </button>
            <button className="ic" title={t("លុប", "Delete")} onClick={() => remove(e)}>
              <Trash2 />
            </button>
          </div>
        </article>
      ))}
    </div>
  </section>
);
