"use client";
import { Check, Eye, EyeOff, FileVideo, Play, Plus, RotateCcw, Search, SquarePen, Trash2, Upload, Video, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { load, save, youtubeId } from "@/lib/data";
import type { Entry } from "./Calendar";
import { Modal, Spinner, type T } from "./ui";

type Lesson = {
  id: string;
  titleKm: string;
  titleEn: string;
  description: string;
  category: string;
  sort: number;
  duration: number | null;
  size: number | null;
  video: string | null;
  thumb: string | null;
  status?: "draft" | "published";
  ready?: boolean;
  codecs?: string | null;
};
type Progress = Record<string, { position: number; completed: boolean }>;
type UploadState = { kind: "video" | "thumb"; id?: string; received: number; size: number; state: "idle" | "uploading" | "processing" | "ready" | "failed" | "cancelled"; error?: string };

const EDIT = { "Content-Type": "application/json", "X-Angkor": "lesson-editor" };
const mb = (n: number) => (n < 1048576 ? Math.max(1, Math.round(n / 1024)) + " KB" : (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + " MB");
const clock = (s: number | null) => (s == null ? "" : Math.floor(s / 60) + ":" + String(Math.round(s % 60)).padStart(2, "0"));

/**
 * Video lessons. Visitors browse, search and play published uploads; the owner uploads MP4 files from this
 * computer, saves drafts and publishes. Earlier personal YouTube records and the intro lesson stay visible.
 */
export default function Lessons({
  t,
  open,
  legacy,
  intro,
  playLegacy,
  editLegacy,
  deleteLegacy,
}: {
  t: T;
  open: string; // a lesson chosen on the dashboard: "#lessons/<id>"
  legacy: Entry[];
  intro: Entry;
  playLegacy: (e: Entry) => void;
  editLegacy: (e: Entry) => void;
  deleteLegacy: (e: Entry) => void;
}) {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [progress, setProgress] = useState<Progress>({});
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [editing, setEditing] = useState<Lesson | null>(null);
  const [playing, setPlaying] = useState<Lesson | null>(null);
  const [deleting, setDeleting] = useState<Lesson | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const title = (l: Lesson) => t(l.titleKm || l.titleEn, l.titleEn || l.titleKm);

  async function refresh() {
    try {
      const r = await fetch("/api/lessons", { cache: "no-store" });
      if (!r.ok) throw Error();
      const j = await r.json();
      const local: Progress = load("lesson-progress", {});
      setLessons(j.lessons);
      setCanManage(j.canManage);
      setSignedIn(j.signedIn);
      setProgress(j.signedIn ? j.progress : local);
      setFailed(false);
      return j.lessons as Lesson[];
    } catch {
      setFailed(true);
      return null;
    } finally {
      setLoaded(true);
    }
  }
  useEffect(() => {
    refresh();
  }, []);

  useEffect(() => {
    if (!open || !loaded) return;
    history.replaceState(null, "", "#lessons"); // a reload shows the page, not the player again
    const l = lessons.find((x) => x.id === open);
    if (l?.video) setPlaying(l);
    else if (open === "intro") playLegacy(intro);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, loaded]);

  async function act(body: object) {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/lessons", { method: "POST", headers: EDIT, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(j.error || String(r.status));
      await refresh();
      return j;
    } catch (e) {
      setError(String((e as Error).message));
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function keepProgress(id: string, position: number, completed: boolean) {
    const next = { ...progress, [id]: { position, completed } };
    setProgress(next);
    if (!signedIn) return void save("lesson-progress", next);
    await fetch("/api/lessons/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Angkor": "editor" },
      body: JSON.stringify({ id, position, completed }),
    }).catch(() => {});
  }

  const match = (s: string) => s.toLowerCase().includes(query.toLowerCase().trim());
  const categories = [...new Set(lessons.map((l) => l.category).filter(Boolean))];
  const shared = lessons.filter((l) => (!category || l.category === category) && match([l.titleKm, l.titleEn, l.description, l.category].join(" ")));
  const extra = [...legacy, intro].filter((e) => !category && match(e.title + " " + e.body));
  const done = lessons.filter((l) => progress[l.id]?.completed).length + [...legacy, intro].filter((e) => e.done).length;
  const total = lessons.length + legacy.length + 1;
  const part = (l: Lesson) => (l.duration && !progress[l.id]?.completed ? Math.min(100, ((progress[l.id]?.position || 0) / l.duration) * 100) : 0);
  // What to watch next: the lesson that was started, else the first one that is not finished.
  const playable = lessons.filter((l) => l.video && (!l.status || l.status === "published") && !progress[l.id]?.completed);
  const next = playable.find((l) => (progress[l.id]?.position || 0) > 5) || playable[0];
  const started = !!next && (progress[next.id]?.position || 0) > 5;

  return (
    <>
      <section className="learnhero">
        <div className="learntext">
          <h2>{!next ? t("រៀនជួញដូរតាមវីដេអូ", "Learn trading by video") : started ? t("បន្តរៀន", "Continue learning") : t("មេរៀនបន្ទាប់", "Up next")}</h2>
          {next ? (
            <>
              <p>{title(next)}</p>
              {started && (
                <i className="meter">
                  <i style={{ width: part(next) + "%" }} />
                </i>
              )}
              <button className="primary" onClick={() => setPlaying(next)}>
                <Play size={17} fill="currentColor" />
                {started ? t("បន្តមើល", "Resume") + " · " + clock(progress[next.id].position) : t("ចាប់ផ្ដើមមេរៀន", "Start lesson")}
              </button>
            </>
          ) : (
            <p>{t("មើលវីដេអូ ហើយសម្គាល់មេរៀនដែលបានរៀនចប់។", "Play lessons and mark them complete as you learn.")}</p>
          )}
        </div>
        <div className="learned">
          <b>
            {done} / {total}
          </b>
          <small>{t("មេរៀនបានរៀនចប់", "lessons completed")}</small>
          <i className="meter">
            <i style={{ width: (done / total) * 100 + "%" }} />
          </i>
        </div>
      </section>
      <div className="learnbar">
        <div className="finder">
          <Search size={18} />
          <input placeholder={t("ស្វែងរកមេរៀន…", "Search lessons…")} aria-label={t("ស្វែងរកមេរៀន", "Search lessons")} type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        {categories.length > 0 && (
          <div className="pills" role="group" aria-label={t("ប្រភេទ", "Category")}>
            {["", ...categories].map((c) => (
              <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}>
                {c || t("ទាំងអស់", "All")}
              </button>
            ))}
          </div>
        )}
        <div className="grow" />
        {canManage && (
          <button
            className="primary"
            onClick={() => {
              setError("");
              setEditing({ id: "", titleKm: "", titleEn: "", description: "", category: "", sort: lessons.length, duration: null, size: null, video: null, thumb: null });
            }}
          >
            <Plus size={18} />
            {t("បន្ថែមមេរៀន", "Add lesson")}
          </button>
        )}
      </div>
      {failed && <div className="warning">{t("មិនអាចផ្ទុកមេរៀនបាន។ សូមព្យាយាមម្ដងទៀត។", "Unable to load lessons. Please try again.")}</div>}
      {error && !editing && !deleting && <div className="warning">{error}</div>}
      {loaded && !shared.length && !extra.length && (
        <section className="empty">
          <Video />
          <h2>{t("រកមិនឃើញមេរៀន", "No matching lessons")}</h2>
        </section>
      )}
      <div className="cards lesson">
        {shared.map((l) => (
          <article key={l.id}>
            <button className="thumb" aria-label={"Play " + title(l)} onClick={() => l.video && setPlaying(l)} disabled={!l.video}>
              {l.thumb ? (
                <img alt="" loading="lazy" src={l.thumb} />
              ) : l.video ? (
                <video src={l.video + "#t=1"} preload="metadata" muted playsInline tabIndex={-1} />
              ) : (
                <FileVideo className="nofile" />
              )}
              {l.video && (
                <span className="play">
                  <Play fill="currentColor" size={22} />
                </span>
              )}
              {progress[l.id]?.completed && (
                <b>
                  <Check size={14} />
                  {t("រៀនចប់", "Completed")}
                </b>
              )}
              {!!l.duration && <i className="duration">{clock(l.duration)}</i>}
              {part(l) > 0 && (
                <i className="meter">
                  <i style={{ width: part(l) + "%" }} />
                </i>
              )}
            </button>
            <div className="cardpad">
              {(l.category || (canManage && l.status)) && (
                <small>
                  {[l.category, canManage && (l.status === "published" ? t("បានផ្សាយ", "Published") : t("សេចក្ដីព្រាង", "Draft"))].filter(Boolean).join(" · ")}
                </small>
              )}
              <h3>{title(l)}</h3>
              <p>{l.description}</p>
              <div className="cardfoot">
                <button className="gold" disabled={!l.video} onClick={() => setPlaying(l)}>
                  <Video size={17} />
                  {l.video ? t("មើលមេរៀន", "Play lesson") : t("មិនទាន់មានវីដេអូ", "No video yet")}
                </button>
                <div className="grow" />
                {canManage && (
                  <div className="actions">
                    <button
                      className="ic"
                      disabled={busy || (!l.ready && l.status !== "published")}
                      title={l.status === "published" ? t("ឈប់ផ្សាយ", "Unpublish") : t("ផ្សាយ", "Publish")}
                      onClick={() => act({ action: l.status === "published" ? "unpublish" : "publish", id: l.id })}
                    >
                      {l.status === "published" ? <EyeOff /> : <Eye />}
                    </button>
                    <button title={t("កែប្រែ", "Edit")} className="ic" onClick={() => (setError(""), setEditing(l))}>
                      <SquarePen />
                    </button>
                    <button title={t("លុប", "Delete")} className="ic" onClick={() => (setError(""), setDeleting(l))}>
                      <Trash2 />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </article>
        ))}
        {extra.map((e) => (
          <article key={e.id}>
            <button className={"thumb " + (e.id === "intro" ? "intro" : "")} aria-label={"Play " + e.title} onClick={() => playLegacy(e)}>
              {e.id === "intro" ? (
                <img alt="" src="/lesson.svg" />
              ) : (
                <img alt="" loading="lazy" src={"https://i.ytimg.com/vi/" + youtubeId(e.url) + "/hqdefault.jpg"} onError={(ev) => (ev.currentTarget.style.display = "none")} />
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
            <div className="cardpad">
              {e.id !== "intro" && <small>{t("តំណ YouTube ផ្ទាល់ខ្លួន (ចាស់)", "Personal YouTube link (earlier)")}</small>}
              <h3>{e.title}</h3>
              <p>{e.body}</p>
              <div className="cardfoot">
                <button className="gold" onClick={() => playLegacy(e)}>
                  <Video size={17} />
                  {t("មើលមេរៀន", "Play lesson")}
                </button>
                <div className="grow" />
                {e.id !== "intro" && (
                  <div className="actions">
                    <button title={t("កែប្រែ", "Edit")} className="ic" onClick={() => editLegacy(e)}>
                      <SquarePen />
                    </button>
                    <button title={t("លុប", "Delete")} className="ic" onClick={() => deleteLegacy(e)}>
                      <Trash2 />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {editing && (
        <Editor
          t={t}
          lesson={editing}
          close={async () => {
            setEditing(null);
            await refresh();
          }}
          saved={async (id) => {
            const list = await refresh();
            const fresh = list?.find((l) => l.id === id);
            if (fresh) setEditing(fresh);
          }}
          publish={async (id, on) => {
            const j = await act({ action: on ? "publish" : "unpublish", id });
            if (j?.lesson) setEditing(j.lesson);
            return !!j;
          }}
          busy={busy}
          error={error}
        />
      )}
      {deleting && (
        <Modal title={t("លុបមេរៀននេះ?", "Delete this lesson?")} close={() => !busy && setDeleting(null)}>
          <p>{title(deleting)}</p>
          <small>{t("វីដេអូ និងរូបភាពដែលបានផ្ទុកឡើងនឹងត្រូវលុបចោល។", "The uploaded video and thumbnail are removed.")}</small>
          {error && <small className="neg">{error}</small>}
          <button disabled={busy} className="primary" onClick={async () => (await act({ action: "delete", id: deleting.id })) && setDeleting(null)}>
            {t("បញ្ជាក់ការលុប", "Confirm delete")}
          </button>
        </Modal>
      )}
      {playing && (
        <Player
          t={t}
          lesson={playing}
          title={title(playing)}
          saved={progress[playing.id]}
          keep={(pos, completed) => keepProgress(playing.id, pos, completed)}
          close={() => setPlaying(null)}
        />
      )}
    </>
  );
}

/** Responsive 16:9 player with native seek, volume and fullscreen, plus speed buttons and resume. */
function Player({
  t,
  lesson,
  title,
  saved,
  keep,
  close,
}: {
  t: T;
  lesson: Lesson;
  title: string;
  saved?: { position: number; completed: boolean };
  keep: (position: number, completed: boolean) => void;
  close: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const last = useRef(0);
  const [rate, setRate] = useState(1);
  const [problem, setProblem] = useState("");
  const [completed, setCompleted] = useState(!!saved?.completed);
  const finish = () => {
    if (ref.current) keep(ref.current.currentTime, completed);
    close();
  };
  return (
    <Modal title={title} close={finish} wide>
      <video
        ref={ref}
        className="video"
        src={lesson.video!}
        controls
        playsInline
        autoPlay
        preload="metadata"
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (saved && saved.position > 5 && saved.position < v.duration - 5) v.currentTime = saved.position;
        }}
        onTimeUpdate={(e) => {
          const now = e.currentTarget.currentTime;
          if (Math.abs(now - last.current) > 15) {
            last.current = now;
            keep(now, completed);
          }
        }}
        onEnded={() => {
          setCompleted(true);
          keep(0, true);
        }}
        onError={(e) => {
          const code = e.currentTarget.error?.code;
          setProblem(
            code === 4
              ? t("Browser នេះមិនអាចចាក់វីដេអូនេះបាន (Codec មិនគាំទ្រ ឬមិនមានឯកសារ)។", "This browser cannot play this video (unsupported codec or missing file).")
              : t("មិនអាចទាញយកវីដេអូបាន។ សូមព្យាយាមម្ដងទៀត។", "The video could not be loaded. Please try again."),
          );
        }}
      />
      {problem && <small className="neg">{problem}</small>}
      <div className="speeds" role="group" aria-label="Playback speed">
        {[0.75, 1, 1.25, 1.5, 2].map((r) => (
          <button
            key={r}
            aria-pressed={rate === r}
            onClick={() => {
              setRate(r);
              if (ref.current) ref.current.playbackRate = r;
            }}
          >
            {r}×
          </button>
        ))}
      </div>
      {lesson.description && <p>{lesson.description}</p>}
      <button
        className="primary"
        onClick={() => {
          setCompleted(!completed);
          keep(ref.current?.currentTime || 0, !completed);
        }}
      >
        {completed ? t("សម្គាល់ថាមិនទាន់ចប់", "Mark incomplete") : t("សម្គាល់ថារៀនចប់", "Mark complete")}
      </button>
    </Modal>
  );
}

/** Owner editor: select a video from this computer, preview, save as draft (uploads), then publish. */
function Editor({
  t,
  lesson,
  close,
  saved,
  publish,
  busy,
  error,
}: {
  t: T;
  lesson: Lesson;
  close: () => void;
  saved: (id: string) => Promise<void>;
  publish: (id: string, on: boolean) => Promise<boolean>;
  busy: boolean;
  error: string;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [thumb, setThumb] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [length, setLength] = useState<number | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [up, setUp] = useState<UploadState | null>(null);
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState("");
  const [over, setOver] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const pending = useRef<{ video?: string; thumb?: string }>({});

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  function pick(f: File | undefined | null) {
    setProblem("");
    setPreviewError("");
    if (!f) return;
    if (!/\.(mp4|m4v)$/i.test(f.name) || (f.type && !["video/mp4", "video/x-m4v"].includes(f.type)))
      return setProblem(t("សូមជ្រើសឯកសារ MP4 (H.264)។", "Choose an MP4 file (H.264 video)."));
    setFile(f);
    setLength(null);
    setUp(null);
    pending.current.video = undefined;
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(f));
  }

  async function send(kind: "video" | "thumb", f: File, lessonId: string) {
    const ctl = new AbortController();
    abort.current = ctl;
    let id = pending.current[kind];
    let received = 0;
    let chunk = 8 * 1024 * 1024;
    if (id) {
      // Resume: ask the server how much it already has.
      const r = await fetch("/api/uploads/" + id, { cache: "no-store", signal: ctl.signal });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.state === "uploading") received = j.received;
      else id = undefined;
    }
    if (!id) {
      const r = await fetch("/api/uploads", {
        method: "POST",
        headers: EDIT,
        signal: ctl.signal,
        body: JSON.stringify({ lessonId, kind, filename: f.name, size: f.size }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(Error(j.error || "upload refused"), { final: true });
      id = j.id as string;
      chunk = j.chunk;
      pending.current[kind] = id;
    }
    setUp({ kind, id, received, size: f.size, state: "uploading" });
    while (received < f.size) {
      const r = await fetch("/api/uploads/" + id + "?offset=" + received, {
        method: "PUT",
        headers: { "Content-Type": "application/octet-stream", "X-Angkor": "lesson-editor" },
        body: f.slice(received, received + chunk),
        signal: ctl.signal,
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 409 && typeof j.received === "number") received = j.received;
      else if (!r.ok) throw Object.assign(Error(j.error || "upload failed"), { final: r.status !== 409 && r.status < 500 });
      else received = j.received;
      setUp({ kind, id, received, size: f.size, state: "uploading" });
    }
    setUp({ kind, id, received, size: f.size, state: "processing" });
    const r = await fetch("/api/uploads/" + id, { method: "POST", headers: EDIT, signal: ctl.signal, body: "{}" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(Error(j.error || "processing failed"), { final: true });
    pending.current[kind] = undefined;
    setUp({ kind, id, received, size: f.size, state: "ready" });
  }

  async function saveDraft() {
    if (working || busy) return; // no double submission
    const f = new FormData(form.current!);
    const v = (k: string) => String(f.get(k) || "").trim();
    if (!v("titleKm") && !v("titleEn")) return setProblem(t("សូមបញ្ចូលចំណងជើង។", "Enter a title."));
    if (!lesson.id && !file) return setProblem(t("សូមជ្រើសវីដេអូពីកុំព្យូទ័រ។", "Select a video from this computer."));
    setWorking(true);
    setProblem("");
    try {
      const r = await fetch("/api/lessons", {
        method: "POST",
        headers: EDIT,
        body: JSON.stringify({
          action: "save",
          lesson: { id: lesson.id || undefined, titleKm: v("titleKm"), titleEn: v("titleEn"), description: v("description"), category: v("category"), sort: Number(v("sort")) },
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(Error(j.error || "save failed"), { final: true });
      const id = j.lesson.id as string;
      lesson.id = id;
      if (thumb) {
        await send("thumb", thumb, id);
        setThumb(null);
      }
      if (file) {
        await send("video", file, id);
        setFile(null);
      }
      await saved(id);
    } catch (e: any) {
      if (e?.name === "AbortError") setUp((u) => (u ? { ...u, state: "cancelled" } : u));
      else {
        setProblem(String(e?.message || e));
        setUp((u) => (u ? { ...u, state: "failed", error: String(e?.message || e) } : u));
        if (e?.final) pending.current = {};
      }
    } finally {
      setWorking(false);
      abort.current = null;
    }
  }

  async function cancel() {
    abort.current?.abort();
    const id = up?.id;
    if (id)
      await fetch("/api/uploads/" + id, { method: "DELETE", headers: { "X-Angkor": "lesson-editor" } }).catch(() => {});
    pending.current = {};
    setUp((u) => (u ? { ...u, state: "cancelled" } : u));
  }

  const pct = up ? Math.floor((up.received / up.size) * 100) : 0;
  const status: Record<UploadState["state"], ReactNode> = {
    idle: "",
    uploading: t("កំពុងផ្ទុកឡើង", "Uploading") + ` ${pct}% · ${mb(up?.received || 0)} / ${mb(up?.size || 0)}`,
    processing: t("កំពុងពិនិត្យវីដេអូ…", "Checking the video…"),
    ready: t("រួចរាល់ · អាចចាក់បាន", "Ready · playable"),
    failed: t("បរាជ័យ", "Failed") + (up?.error ? ": " + up.error : ""),
    cancelled: t("បានបោះបង់", "Cancelled"),
  };
  const canPublish = !!lesson.id && !!lesson.ready && !working && !file;

  return (
    <Modal title={lesson.id ? t("កែមេរៀន", "Edit lesson") : t("បន្ថែមមេរៀន", "Add lesson")} close={() => !working && close()} wide>
      <form ref={form} className="lessonform" onSubmit={(e) => (e.preventDefault(), saveDraft())}>
        <div
          className={"dropzone " + (over ? "over" : "")}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            pick(e.dataTransfer.files?.[0]);
          }}
        >
          {preview ? (
            <video
              className="video"
              src={preview}
              controls
              playsInline
              muted
              onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
              onError={() => setPreviewError(t("Browser នេះមិនអាចចាក់ឯកសារនេះបាន។", "This browser cannot play this file."))}
            />
          ) : lesson.video ? (
            <video className="video" src={lesson.video} controls playsInline preload="metadata" />
          ) : (
            <Upload size={30} />
          )}
          <label className="outline">
            <FileVideo size={17} />
            {lesson.video || file ? t("ជ្រើសវីដេអូថ្មី", "Replace video") : t("ជ្រើសវីដេអូពីកុំព្យូទ័រ", "Select video from computer")}
            <input type="file" accept="video/mp4,.mp4,.m4v" hidden onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          <small>
            {file
              ? `${file.name} · ${mb(file.size)}${length ? " · " + clock(length) : ""}`
              : lesson.video
                ? [lesson.codecs, lesson.size ? mb(lesson.size) : "", clock(lesson.duration)].filter(Boolean).join(" · ")
                : t("ឬអូសឯកសារ MP4 មកទីនេះ · H.264 និង AAC", "or drag an MP4 here · H.264 video, AAC audio")}
          </small>
          {previewError && <small className="neg">{previewError}</small>}
        </div>
        <div className="lessonfields">
          <label className="field">
            {t("ចំណងជើង (ខ្មែរ)", "Title (Khmer)")}
            <input name="titleKm" maxLength={160} defaultValue={lesson.titleKm} autoFocus />
          </label>
          <label className="field">
            {t("ចំណងជើង (English)", "Title (English)")}
            <input name="titleEn" maxLength={160} defaultValue={lesson.titleEn} />
          </label>
          <label className="field">
            {t("សេចក្ដីពិពណ៌នា", "Description")}
            <textarea name="description" rows={3} maxLength={5000} defaultValue={lesson.description} />
          </label>
          <div className="pair2">
            <label className="field">
              {t("វគ្គ / ប្រភេទ", "Course / category")}
              <input name="category" maxLength={80} defaultValue={lesson.category} />
            </label>
            <label className="field">
              {t("លំដាប់", "Sort order")}
              <input name="sort" type="number" min={0} max={9999} defaultValue={lesson.sort} />
            </label>
          </div>
          <label className="field">
            {t("រូបភាពតំណាង (បើមាន)", "Thumbnail (optional)")}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setThumb(e.target.files?.[0] || null)} />
          </label>
        </div>
        {up && up.state !== "idle" && (
          <div className={"uploadstate " + up.state}>
            <div className="bar">
              <i style={{ width: (up.state === "ready" || up.state === "processing" ? 100 : pct) + "%" }} />
            </div>
            <small>
              {up.kind === "thumb" ? t("រូបភាព", "Thumbnail") + " · " : ""}
              {status[up.state]}
            </small>
            {up.state === "uploading" && (
              <button type="button" className="ic" title={t("បោះបង់", "Cancel")} onClick={cancel}>
                <X />
              </button>
            )}
            {(up.state === "failed" || up.state === "cancelled") && (file || thumb) && (
              <button type="button" className="outline" onClick={saveDraft}>
                <RotateCcw size={16} /> {t("ព្យាយាមម្ដងទៀត", "Retry")}
              </button>
            )}
          </div>
        )}
        {(problem || error) && <small className="neg">{problem || error}</small>}
        <div className="lessonbuttons">
          <button className="outline" disabled={working || busy}>
            {working && <Spinner />}
            {working ? t("កំពុងរក្សាទុក…", "Saving…") : t("រក្សាទុកជាសេចក្ដីព្រាង", "Save draft")}
          </button>
          {lesson.status === "published" ? (
            <button type="button" className="outline" disabled={busy || working} onClick={() => publish(lesson.id, false)}>
              <EyeOff size={16} /> {t("ឈប់ផ្សាយ", "Unpublish")}
            </button>
          ) : (
            <button
              type="button"
              className="primary"
              disabled={!canPublish || busy}
              title={canPublish ? "" : t("រក្សាទុក និងផ្ទុកវីដេអូដែលអាចចាក់បានជាមុនសិន", "Save a playable video first")}
              onClick={() => publish(lesson.id, true)}
            >
              <Eye size={16} /> {t("ផ្សាយ", "Publish")}
            </button>
          )}
        </div>
        <small className="muted">
          {t(
            "វីដេអូត្រូវបានរក្សាទុកលើ Server នេះ។ សេចក្ដីព្រាងមើលឃើញតែម្ចាស់ប៉ុណ្ណោះ។",
            "Videos are stored on this server. Drafts are visible to the owner only.",
          )}
        </small>
      </form>
    </Modal>
  );
}
