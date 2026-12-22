"use client";
// For administrators: a lesson with its video, picture, words and place, and the categories. The server checks every one of these again.
import { ArrowDown, ArrowUp, Check, FileVideo, ImagePlus, Plus, Trash2, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { clock, parseClock, type Category, type Lesson } from "@/lib/academy";
import { youtubeId } from "@/lib/data";
import { categoryOf } from "./LessonParts";
import { Segments } from "./Parts";
import { Modal, Spinner, type T } from "./ui";

const EDIT = { "Content-Type": "application/json", "X-Angkor": "lesson-editor" };
type Kind = "video" | "thumb";
type Sending = { kind: Kind; id?: string; received: number; size: number; state: "uploading" | "processing" | "failed" | "cancelled" };
const mb = (n: number) => (n < 1048576 ? Math.max(1, Math.round(n / 1024)) + " KB" : (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + " MB");
const post = async (url: string, body: object, signal?: AbortSignal) => {
  const r = await fetch(url, { method: "POST", headers: EDIT, body: JSON.stringify(body), signal });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(Error(j.error || "request failed"), { status: r.status, body: j });
  return j;
};
/** The words of the server for a reader. What it says about a file (codec, length) is exact, so it is added as it came. */
function explain(t: T, e: any): string {
  const said = String(e?.message || "");
  if (e?.status === 401) return t("ការចូលគណនីរបស់អ្នកបានផុតកំណត់។ សូមចូលម្ដងទៀត។", "Your sign-in has ended. Please sign in again.");
  if (e?.status === 403) return t("មានតែអ្នកគ្រប់គ្រងទេដែលអាចធ្វើបាន។", "Only administrators can do this.");
  if (/YouTube/.test(said)) return t("តំណនេះមិនមែនជាវីដេអូ YouTube ត្រឹមត្រូវទេ។", "This is not a valid YouTube video link.");
  if (said === "file too large") return t("ឯកសារធំពេក។ កំណត់អតិបរមា៖ ", "The file is too large. The limit is ") + mb(e.body.max);
  if (said === "category exists") return t("ប្រភេទនេះមានរួចហើយ។", "This category exists already.");
  if (said === "category in use") return t("ប្រភេទនេះកំពុងប្រើក្នុងមេរៀន៖ ", "This category is in use. Lessons: ") + e.body.lessons;
  if (!e?.status) return t("គេហទំព័រមិនបានឆ្លើយតប។ សូមពិនិត្យការភ្ជាប់។", "The website did not answer. Check your connection.");
  return t("មិនអាចរក្សាទុកបាន៖ ", "Could not save: ") + said;
}

export default function LessonEditor({ t, lesson: first, count, categories, close }: { t: T; lesson: Lesson | null; count: number; categories: Category[]; close: () => void }) {
  const [lesson, setLesson] = useState(first); // as the server knows it; null until the first save
  const [source, setSource] = useState<Lesson["source"]>(first?.source ?? "upload");
  const [link, setLink] = useState(first?.youtube ? "https://youtu.be/" + first.youtube : "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [length, setLength] = useState<number | null>(null);
  const [thumb, setThumb] = useState<File | null>(null);
  const [picture, setPicture] = useState("");
  const [up, setUp] = useState<Sending | null>(null);
  const [working, setWorking] = useState<"" | "save" | "publish" | "unpublish">("");
  const [problem, setProblem] = useState("");
  const [saved, setSaved] = useState(false);
  const [over, setOver] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const pending = useRef<{ video?: string; thumb?: string }>({}); // uploads that can go on where they stopped
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);
  useEffect(() => () => void (picture && URL.revokeObjectURL(picture)), [picture]);
  const published = lesson?.status === "published";
  const video = youtubeId(link.trim());

  function pick(f: File | undefined | null) {
    setProblem("");
    if (!f) return;
    if (!/\.(mp4|m4v)$/i.test(f.name) || (f.type && !["video/mp4", "video/x-m4v"].includes(f.type))) return setProblem(t("សូមជ្រើសឯកសារ MP4 (H.264)។", "Choose an MP4 file (H.264 video)."));
    setSaved(false);
    setFile(f);
    setLength(null);
    setUp(null);
    pending.current.video = undefined;
    setPreview(URL.createObjectURL(f));
  }
  function pickPicture(f: File | undefined) {
    setProblem("");
    if (!f) return;
    if (!/\.(jpe?g|png|webp)$/i.test(f.name)) return setProblem(t("សូមជ្រើសរូបភាព JPEG, PNG ឬ WebP។", "Choose a JPEG, PNG or WebP picture."));
    setSaved(false);
    setThumb(f);
    pending.current.thumb = undefined;
    setPicture(URL.createObjectURL(f));
  }

  /** Sends a file in pieces. After an interruption it goes on where the server stopped. */
  async function send(kind: Kind, f: File, lessonId: string) {
    const { signal } = (abort.current = new AbortController());
    let id = pending.current[kind];
    let received = 0;
    let chunk = 8 * 1024 * 1024;
    if (id) {
      const r = await fetch("/api/uploads/" + id, { cache: "no-store", signal });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.state === "uploading") received = j.received;
      else id = undefined;
    }
    if (!id) {
      const j = await post("/api/uploads", { lessonId, kind, filename: f.name, size: f.size }, signal);
      id = pending.current[kind] = j.id as string;
      chunk = j.chunk;
    }
    const say = (state: Sending["state"]) => setUp({ kind, id, received, size: f.size, state });
    say("uploading");
    while (received < f.size) {
      const r = await fetch("/api/uploads/" + id + "?offset=" + received, {
        method: "PUT",
        headers: { "Content-Type": "application/octet-stream", "X-Angkor": "lesson-editor" },
        body: f.slice(received, received + chunk),
        signal,
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok && !(r.status === 409 && typeof j.received === "number")) throw Object.assign(Error(j.error || "upload failed"), { status: r.status, body: j });
      received = j.received;
      say("uploading");
    }
    say("processing");
    await post("/api/uploads/" + id, {}, signal);
    pending.current[kind] = undefined;
    setUp(null);
  }

  async function store(then: "save" | "publish") {
    if (working) return; // no double submission
    const f = new FormData(form.current!);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const duration = parseClock(v("duration"));
    setSaved(false);
    if (!v("titleKm") && !v("titleEn")) return setProblem(t("សូមបញ្ចូលចំណងជើង។", "Enter a title."));
    if (source === "youtube" && !video) return setProblem(explain(t, Error("YouTube")));
    if (source === "youtube" && duration === null) return setProblem(t("សូមសរសេររយៈពេលដូចជា 12:30។", "Write the duration like 12:30."));
    if (source === "upload" && !file && !lesson?.uploaded && (then === "publish" || published)) return setProblem(t("សូមជ្រើសវីដេអូពីកុំព្យូទ័រ។", "Select a video from this computer."));
    setWorking(then);
    setProblem("");
    let kind: Kind | "" = "";
    try {
      let now: Lesson = (
        await post("/api/lessons", {
          action: "save",
          lesson: {
            id: lesson?.id,
            titleKm: v("titleKm"),
            titleEn: v("titleEn"),
            description: v("description"),
            descriptionKm: v("descriptionKm"),
            category: v("category"),
            sort: Number(v("sort")),
            featured: f.get("featured") === "on",
            ...(source === "builtin" ? {} : { source }),
            ...(source === "youtube" ? { youtubeUrl: link.trim(), duration } : {}),
          },
        })
      ).lesson;
      setLesson(now); // from here on a second try changes this lesson instead of making another one
      if (thumb) {
        kind = "thumb";
        await send("thumb", thumb, now.id);
        setThumb(null);
      }
      if (file && source === "upload") {
        kind = "video";
        await send("video", file, now.id);
        setFile(null);
      }
      if (then === "publish") {
        now = (await post("/api/lessons", { action: "publish", id: now.id })).lesson;
        return close();
      }
      if (kind) {
        const all = await (await fetch("/api/lessons", { cache: "no-store" })).json();
        now = all.lessons.find((l: Lesson) => l.id === now.id) ?? now;
      }
      setLesson(now);
      setSaved(true);
    } catch (e: any) {
      const stopped = e?.name === "AbortError";
      if (!stopped) setProblem(explain(t, e));
      if (e?.status && e.status !== 409 && e.status < 500) pending.current = {};
      setUp((u) => u && { ...u, state: stopped ? "cancelled" : "failed" });
    } finally {
      setWorking("");
      abort.current = null;
    }
  }
  async function unpublish() {
    if (working || !lesson) return;
    setWorking("unpublish");
    setProblem("");
    try {
      setLesson((await post("/api/lessons", { action: "unpublish", id: lesson.id })).lesson);
    } catch (e) {
      setProblem(explain(t, e));
    } finally {
      setWorking("");
    }
  }
  function cancel() {
    abort.current?.abort();
    if (up?.id) fetch("/api/uploads/" + up.id, { method: "DELETE", headers: { "X-Angkor": "lesson-editor" } }).catch(() => {});
    pending.current = {};
  }

  const pct = up ? Math.floor((up.received / up.size) * 100) : 0;
  const shown = picture || lesson?.thumb;
  const stored = lesson?.source === "upload" && lesson.video;
  return (
    <Modal title={lesson ? t("កែមេរៀន", "Edit lesson") : t("បន្ថែមមេរៀន", "Add lesson")} close={() => !working && close()} wide>
      <form ref={form} className="lnform" onChange={() => setSaved(false)} onSubmit={(e) => (e.preventDefault(), store("save"))}>
        <Segments
          label={t("ប្រភពវីដេអូ", "Video source")}
          value={source}
          change={setSource}
          choices={[
            ...(first?.source === "builtin" ? ([["builtin", t("វីដេអូរបស់គេហទំព័រ", "Website video")]] as const) : []),
            ["upload", t("ផ្ទុក MP4 ឡើង", "Upload MP4")],
            ["youtube", "YouTube"],
          ]}
        />
        {source === "upload" ? (
          <div
            className={"dropzone " + (over ? "over" : "")}
            onDragOver={(e) => (e.preventDefault(), setOver(true))}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => (e.preventDefault(), setOver(false), pick(e.dataTransfer.files?.[0]))}
          >
            {preview ? (
              <video
                className="video"
                src={preview}
                controls
                playsInline
                muted
                onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
                onError={() => setProblem(t("Browser នេះមិនអាចចាក់ឯកសារនេះបាន។", "This browser cannot play this file."))}
              />
            ) : stored ? (
              <video className="video" src={lesson.video!} controls playsInline preload="metadata" />
            ) : (
              <Upload size={30} />
            )}
            <label className="outline">
              <FileVideo size={17} />
              {stored || file ? t("ជ្រើសវីដេអូថ្មី", "Replace video") : t("ជ្រើសវីដេអូពីកុំព្យូទ័រ", "Select video from computer")}
              <input type="file" className="lnfile" name="videofile" accept="video/mp4,.mp4,.m4v" disabled={!!working} onChange={(e) => pick(e.target.files?.[0])} />
            </label>
            <small>
              {file
                ? [file.name, mb(file.size), clock(length)].filter(Boolean).join(" · ")
                : stored
                  ? [lesson.codecs, lesson.size ? mb(lesson.size) : "", clock(lesson.duration)].filter(Boolean).join(" · ")
                  : t("ឬអូសឯកសារ MP4 មកទីនេះ · H.264 និង AAC", "or drag an MP4 here · H.264 video, AAC audio")}
            </small>
          </div>
        ) : source === "youtube" ? (
          <>
            <div className="pair2">
              <label className="field">
                {t("តំណវីដេអូ YouTube", "YouTube video link")}
                <input type="url" name="youtube" inputMode="url" maxLength={2048} placeholder="https://www.youtube.com/watch?v=…" value={link} onChange={(e) => setLink(e.target.value)} />
              </label>
              <label className="field">
                {t("រយៈពេល (បើដឹង)", "Duration (if known)")}
                <input name="duration" placeholder="12:30" maxLength={8} defaultValue={lesson?.source === "youtube" ? clock(lesson.duration) : ""} />
              </label>
            </div>
            <small>
              {t(
                "ប្រើតែវីដេអូរបស់អ្នក ឬវីដេអូដែលម្ចាស់អនុញ្ញាតឱ្យបង្កប់។ អ្នកមើលនឹងភ្ជាប់ទៅ YouTube។",
                "Use only your own video, or one whose owner allows embedding. Viewers connect to YouTube to watch it.",
              )}
            </small>
            {video && (
              <iframe className="video" title={t("មើលសាកល្បង", "Preview")} src={"https://www.youtube-nocookie.com/embed/" + video} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
            )}
          </>
        ) : (
          <video className="video" src={lesson!.video!} poster={lesson!.thumb ?? undefined} controls playsInline preload="metadata" />
        )}
        <div className="lnpair">
          <label className="field">
            {t("ចំណងជើង (ខ្មែរ)", "Title (Khmer)")}
            <input name="titleKm" maxLength={160} defaultValue={lesson?.titleKm} />
          </label>
          <label className="field">
            {t("ចំណងជើង (English)", "Title (English)")}
            <input name="titleEn" maxLength={160} defaultValue={lesson?.titleEn} />
          </label>
          <label className="field">
            {t("សេចក្ដីពិពណ៌នា (ខ្មែរ)", "Description (Khmer)")}
            <textarea name="descriptionKm" rows={3} maxLength={5000} defaultValue={lesson?.descriptionKm} />
          </label>
          <label className="field">
            {t("សេចក្ដីពិពណ៌នា (English)", "Description (English)")}
            <textarea name="description" rows={3} maxLength={5000} defaultValue={lesson?.description} />
          </label>
          <label className="field">
            {t("ប្រភេទ", "Category")}
            <select name="category" defaultValue={lesson?.category ?? ""}>
              <option value="">{t("គ្មានប្រភេទ", "No category")}</option>
              {categories.map((c) => (
                <option key={c.name} value={c.name}>
                  {categoryOf(t, c)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            {t("លំដាប់បង្ហាញ", "Display order")}
            <input name="sort" type="number" min={0} max={9999} defaultValue={lesson?.sort ?? count} />
          </label>
        </div>
        <div className="lnthumbrow">
          <span className="lnpic">{shown ? <img alt="" src={shown} /> : <ImagePlus className="lnnofile" />}</span>
          <div>
            <b>{t("រូបភាពតំណាង", "Thumbnail")}</b>
            <small>{t("JPEG, PNG ឬ WebP · 16:9 · រហូតដល់ 5 MB។ បើគ្មាន វីដេអូបង្ហាញវិនាទីដំបូង។", "JPEG, PNG or WebP · 16:9 · up to 5 MB. Without one, an uploaded video shows its first second.")}</small>
            <label className="outline">
              <ImagePlus size={17} />
              {shown ? t("ប្ដូររូបភាព", "Replace picture") : t("ជ្រើសរូបភាព", "Choose picture")}
              <input type="file" className="lnfile" name="thumbfile" accept="image/jpeg,image/png,image/webp" disabled={!!working} onChange={(e) => pickPicture(e.target.files?.[0])} />
            </label>
          </div>
        </div>
        <label className="lncheck">
          <input type="checkbox" name="featured" defaultChecked={lesson?.featured} />
          <span>
            <b>{t("មេរៀនណែនាំ", "Featured lesson")}</b>
            <small>{t("បង្ហាញធំនៅខាងលើទំព័រ ពេលបានផ្សាយ។ មានតែមួយប៉ុណ្ណោះ។", "Shown large at the top once it is published. There is only one.")}</small>
          </span>
        </label>
        {up && (
          <div className={"uploadstate " + up.state}>
            <div className="bar">
              <i style={{ width: (up.state === "processing" ? 100 : pct) + "%" }} />
            </div>
            <small>
              {up.kind === "thumb" ? t("រូបភាព", "Picture") + " · " : ""}
              {up.state === "uploading"
                ? `${pct}% · ${mb(up.received)} / ${mb(up.size)}`
                : up.state === "processing"
                  ? t("កំពុងពិនិត្យ…", "Checking…")
                  : up.state === "failed"
                    ? t("បរាជ័យ", "Failed")
                    : t("បានបោះបង់", "Cancelled")}
            </small>
            {up.state === "uploading" && (
              <button type="button" className="ic" title={t("បោះបង់", "Cancel")} onClick={cancel}>
                <X />
              </button>
            )}
          </div>
        )}
        {problem && (
          <small className="neg" role="alert">
            {problem}
          </small>
        )}
        <div className="lessonbuttons">
          <span className="lnsaved" role="status">
            {saved && (
              <>
                <Check size={17} /> {published ? t("បានរក្សាទុក", "Saved") : t("បានរក្សាទុកជាសេចក្ដីព្រាង", "Saved as a draft")}
              </>
            )}
          </span>
          {published ? (
            <button type="button" className="outline" disabled={!!working} aria-busy={working === "unpublish"} onClick={unpublish}>
              {working === "unpublish" && <Spinner />}
              {t("ឈប់ផ្សាយ", "Unpublish")}
            </button>
          ) : (
            <button type="submit" className="outline" disabled={!!working} aria-busy={working === "save"}>
              {working === "save" && <Spinner />}
              {working === "save" ? t("កំពុងរក្សាទុក…", "Saving…") : t("រក្សាទុកជាសេចក្ដីព្រាង", "Save draft")}
            </button>
          )}
          {published ? (
            <button type="submit" className="primary" disabled={!!working} aria-busy={working === "save"}>
              {working === "save" && <Spinner />}
              {working === "save" ? t("កំពុងរក្សាទុក…", "Saving…") : t("រក្សាទុកការកែប្រែ", "Save changes")}
            </button>
          ) : (
            <button type="button" className="primary" disabled={!!working} aria-busy={working === "publish"} onClick={() => store("publish")}>
              {working === "publish" && <Spinner />}
              {working === "publish" ? t("កំពុងផ្សាយ…", "Publishing…") : t("រក្សាទុក និងផ្សាយ", "Save and publish")}
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
}

/** Names in both languages, their order, new ones. A category that a lesson uses cannot be removed. */
export function Categories({ t, categories: first, lessons, close }: { t: T; categories: Category[]; lessons: Lesson[]; close: () => void }) {
  const [list, setList] = useState(first);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [round, setRound] = useState(0); // a new, empty "add" row after each change
  async function run(body: object) {
    if (busy) return;
    setBusy(true);
    setProblem("");
    try {
      setList((await post("/api/lessons", body)).categories);
      setRound(round + 1);
    } catch (e) {
      setProblem(explain(t, e));
    } finally {
      setBusy(false);
    }
  }
  const move = (i: number, by: number) => {
    const names = list.map((c) => c.name);
    names.splice(i + by, 0, ...names.splice(i, 1));
    run({ action: "category-order", names });
  };
  const row = (c: Category | null, i: number) => (
    <form
      key={(c?.name ?? "new") + round}
      className="lncat"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        run({ action: "category-save", was: c?.name, name: f.get("name"), nameKm: f.get("nameKm") });
      }}
    >
      <input name="name" required maxLength={80} defaultValue={c?.name} aria-label={t("ឈ្មោះ (English)", "Name (English)")} placeholder={t("ប្រភេទថ្មី (English)", "New category (English)")} />
      <input name="nameKm" maxLength={80} defaultValue={c?.nameKm} aria-label={t("ឈ្មោះ (ខ្មែរ)", "Name (Khmer)")} placeholder={t("ឈ្មោះជាខ្មែរ", "Khmer name")} />
      <button className="ic" disabled={busy} title={c ? t("រក្សាទុកឈ្មោះ", "Save name") : t("បន្ថែម", "Add")}>
        {c ? <Check /> : <Plus />}
      </button>
      {c && (
        <>
          <button type="button" className="ic" disabled={busy || i === 0} title={t("ឡើងលើ", "Move up")} onClick={() => move(i, -1)}>
            <ArrowUp />
          </button>
          <button type="button" className="ic" disabled={busy || i === list.length - 1} title={t("ចុះក្រោម", "Move down")} onClick={() => move(i, 1)}>
            <ArrowDown />
          </button>
          <button
            type="button"
            className="ic"
            disabled={busy || lessons.some((l) => l.category === c.name)}
            title={lessons.some((l) => l.category === c.name) ? t("កំពុងប្រើក្នុងមេរៀន", "Used by a lesson") : t("លុប", "Delete")}
            onClick={() => run({ action: "category-delete", name: c.name })}
          >
            <Trash2 />
          </button>
        </>
      )}
    </form>
  );
  return (
    <Modal title={t("ប្រភេទមេរៀន", "Lesson categories")} close={() => !busy && close()} wide>
      <div className="lncats">
        {list.map(row)}
        {row(null, -1)}
      </div>
      {problem && (
        <small className="neg" role="alert">
          {problem}
        </small>
      )}
      <small>{t("ចុចសញ្ញា ✓ ដើម្បីរក្សាទុកឈ្មោះដែលបានកែ។", "Press the check mark to save a changed name.")}</small>
    </Modal>
  );
}
