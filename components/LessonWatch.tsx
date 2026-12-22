"use client";
// The page of one lesson: "#lessons/<id>". Nothing starts to play by itself.
import { ArrowLeft, ArrowRight, Check, CircleCheck, ExternalLink, LogIn, VideoOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { around, isPublished, type Category, type Lesson, type Progress } from "@/lib/academy";
import { aboutOf, categoryOf, LessonPic, Nothing, SIGN_IN, titleOf } from "./LessonParts";
import { Spinner, type T } from "./ui";

export default function LessonWatch({
  t,
  lesson,
  lessons,
  categories,
  progress,
  signedIn,
  keep,
  complete,
}: {
  t: T;
  lesson: Lesson;
  lessons: Lesson[];
  categories: Category[];
  progress: Progress;
  signedIn: boolean;
  keep: (id: string, position: number) => void; // where the video is
  complete: (id: string, on: boolean, position: number) => Promise<"" | "signin" | "failed">;
}) {
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");
  const position = useRef(0);
  const { previous, next, related } = around(lessons, lesson.id);
  const done = signedIn && !!progress[lesson.id]?.completed;
  const category = categories.find((c) => c.name === lesson.category);
  const about = aboutOf(t, lesson);

  async function mark(on: boolean) {
    if (saving) return;
    setSaving(true);
    setProblem("");
    const wrong = await complete(lesson.id, on, on ? 0 : position.current);
    if (wrong)
      setProblem(
        wrong === "signin"
          ? t("ការចូលគណនីរបស់អ្នកបានផុតកំណត់។ សូមចូលម្ដងទៀត។", "Your sign-in has ended. Please sign in again.")
          : t("មិនទាន់បានរក្សាទុកទេ។ សូមពិនិត្យការភ្ជាប់ ហើយសាកម្ដងទៀត។", "Not saved. Check your connection and try again."),
      );
    setSaving(false);
  }

  return (
    <div className="lnwatch">
      <div className="lnmain">
        <div className="lnhead">
          {lesson.category && <small className="lntag">{category ? categoryOf(t, category) : lesson.category}</small>}
          <h2>{titleOf(t, lesson)}</h2>
        </div>
        {lesson.status && !isPublished(lesson) && (
          <p className="lnnote">{t("សេចក្ដីព្រាង៖ មានតែអ្នកគ្រប់គ្រងទេដែលមើលឃើញមេរៀននេះ។", "Draft: only administrators can see this lesson.")}</p>
        )}
        {!lesson.video ? (
          <Nothing icon={<VideoOff />} title={t("មិនទាន់មានវីដេអូ", "No video yet")} />
        ) : lesson.source === "youtube" ? (
          <iframe
            className="lnplayer"
            title={titleOf(t, lesson)}
            src={lesson.video + "?rel=0&playsinline=1"}
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <Player
            t={t}
            lesson={lesson}
            from={progress[lesson.id]?.position ?? 0}
            moved={(s) => (position.current = s)}
            keep={(s) => keep(lesson.id, s)}
            ended={() => (signedIn ? !done && mark(true) : keep(lesson.id, 0))}
          />
        )}
        <div className="lnunder">
          {about && <p className="lnabout">{about}</p>}
          {lesson.video && isPublished(lesson) && (
            <div className="lnmark">
              {!signedIn ? (
                <a className="primary" href={SIGN_IN} target="_top">
                  <LogIn size={17} />
                  {t("ចូលគណនីដើម្បីរក្សាទុក", "Sign in to save progress")}
                </a>
              ) : done ? (
                <>
                  <span className="lnfinished" role="status">
                    <CircleCheck size={19} />
                    {t("រៀនចប់", "Completed")}
                  </span>
                  <button className="outline" disabled={saving} aria-busy={saving} onClick={() => mark(false)}>
                    {saving && <Spinner />}
                    {t("សម្គាល់ថាមិនទាន់ចប់", "Mark as not complete")}
                  </button>
                </>
              ) : (
                <button className="primary" disabled={saving} aria-busy={saving} onClick={() => mark(true)}>
                  {saving ? <Spinner /> : <Check size={18} />}
                  {saving ? t("កំពុងរក្សាទុក…", "Saving…") : t("សម្គាល់ថារៀនចប់", "Mark as complete")}
                </button>
              )}
            </div>
          )}
        </div>
        {problem && (
          <p className="lnproblem" role="alert">
            {problem}
          </p>
        )}
        {lesson.source === "youtube" && lesson.video && (
          <a className="lnoutside" href={lesson.video.replace("www.youtube-nocookie.com/embed/", "www.youtube.com/watch?v=")} target="_blank" rel="noopener noreferrer">
            {t("វីដេអូមិនចាក់? បើកក្នុង YouTube", "Video not playing? Open it on YouTube")}
            <ExternalLink size={16} />
          </a>
        )}
        {(previous || next) && (
          <nav className="lnsteps" aria-label={t("មេរៀនផ្សេង", "Other lessons")}>
            {previous && (
              <a className="lnpanel" rel="prev" href={"#lessons/" + previous.id}>
                <ArrowLeft size={19} />
                <span>
                  <small>{t("មេរៀនមុន", "Previous lesson")}</small>
                  <b>{titleOf(t, previous)}</b>
                </span>
              </a>
            )}
            {next && (
              <a className="lnpanel lnnext" rel="next" href={"#lessons/" + next.id}>
                <span>
                  <small>{t("មេរៀនបន្ទាប់", "Next lesson")}</small>
                  <b>{titleOf(t, next)}</b>
                </span>
                <ArrowRight size={19} />
              </a>
            )}
          </nav>
        )}
      </div>
      {related.length > 0 && (
        <aside className="lnrelated">
          <h3>{t("មេរៀនពាក់ព័ន្ធ", "Related lessons")}</h3>
          {related.map((l) => (
            <a key={l.id} className="lnpanel" href={"#lessons/" + l.id}>
              <LessonPic t={t} lesson={l} progress={signedIn ? progress : {}} />
              <b>{titleOf(t, l)}</b>
            </a>
          ))}
        </aside>
      )}
    </div>
  );
}

/** A video of this website: the browser's own controls (sound, seeking, full screen), speed, and going on where it was left. */
function Player({ t, lesson, from, moved, keep, ended }: { t: T; lesson: Lesson; from: number; moved: (s: number) => void; keep: (s: number) => void; ended: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const start = useRef(from);
  const at = useRef({ now: from, kept: from });
  const store = useRef(keep);
  const [rate, setRate] = useState(1);
  const [problem, setProblem] = useState<"" | "kind" | "load">("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => void (store.current = keep));
  useEffect(() => {
    const leave = () => {
      if (Math.abs(at.current.now - at.current.kept) < 1) return;
      at.current.kept = at.current.now;
      store.current(at.current.now);
    };
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, []);
  const note = (s: number, always = false) => {
    at.current.now = s;
    moved(s);
    if (!always && Math.abs(s - at.current.kept) < 15) return;
    at.current.kept = s;
    keep(s);
  };
  if (problem)
    return (
      <div className="lnplayer lnbroken" role="alert">
        <VideoOff size={34} />
        <b>{t("មិនអាចចាក់វីដេអូនេះបាន", "This video is not available")}</b>
        <small>
          {problem === "kind"
            ? t("រកឯកសារមិនឃើញ ឬ Browser នេះមិនគាំទ្រវីដេអូនេះ។", "The file is missing, or this browser cannot play it.")
            : t("ការទាញយកត្រូវបានកាត់ផ្ដាច់។ សូមពិនិត្យការភ្ជាប់។", "Loading was interrupted. Check your connection.")}
        </small>
        <button
          className="outline"
          onClick={() => {
            start.current = at.current.now;
            setProblem("");
            setAttempt(attempt + 1);
          }}
        >
          {t("ព្យាយាមម្ដងទៀត", "Try again")}
        </button>
      </div>
    );
  return (
    <>
      <video
        key={attempt}
        ref={ref}
        className="lnplayer"
        src={lesson.video!}
        poster={lesson.thumb ?? undefined}
        controls
        playsInline
        preload="metadata"
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          v.playbackRate = rate;
          if (start.current > 5 && start.current < v.duration - 5) v.currentTime = start.current;
        }}
        onTimeUpdate={(e) => !e.currentTarget.ended && note(e.currentTarget.currentTime)}
        onPause={(e) => !e.currentTarget.ended && note(e.currentTarget.currentTime, true)}
        onEnded={() => {
          at.current = { now: 0, kept: 0 };
          moved(0);
          ended();
        }}
        onError={(e) => setProblem(e.currentTarget.error?.code === 4 ? "kind" : "load")}
      />
      <div className="speeds" role="group" aria-label={t("ល្បឿនចាក់", "Playback speed")}>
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
    </>
  );
}
