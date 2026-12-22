"use client";
// The pieces of the Academy page: pictures, cards, the featured lesson, progress, and what is shown while there is nothing to show.
import { BookOpen, Check, ChevronRight, FileVideo, LogIn, Play, RotateCcw } from "lucide-react";
import { useState, type ReactNode } from "react";
import { clock, learned, watched, type Category, type Lesson, type Progress } from "@/lib/academy";
import type { T } from "./ui";

export const titleOf = (t: T, l: Lesson) => t(l.titleKm || l.titleEn, l.titleEn || l.titleKm);
export const aboutOf = (t: T, l: Lesson) => t(l.descriptionKm || l.description, l.description || l.descriptionKm);
export const categoryOf = (t: T, c: Category) => t(c.nameKm || c.name, c.name);
export const SIGN_IN = "/signin-with-chatgpt?return_to=" + encodeURIComponent("/#lessons");

/** The picture of a lesson, always 16:9. Without its own picture an uploaded video shows its first second.
 *  /lesson.svg has its length drawn on it, so it is not written a second time. */
export function LessonPic({ t, lesson: l, progress = {}, children }: { t: T; lesson: Lesson; progress?: Progress; children?: ReactNode }) {
  const [broken, setBroken] = useState("");
  const part = watched(l, progress);
  return (
    <span className="lnpic">
      {l.thumb && broken !== l.thumb ? (
        <img alt="" loading="lazy" src={l.thumb} onError={() => setBroken(l.thumb!)} />
      ) : l.video && l.source !== "youtube" ? (
        <video src={l.video + "#t=1"} preload="metadata" muted playsInline tabIndex={-1} aria-hidden="true" />
      ) : (
        !l.video && <FileVideo className="lnnofile" />
      )}
      {l.video && (
        <span className="lnplay">
          <Play fill="currentColor" size={22} />
        </span>
      )}
      {!!l.duration && l.thumb !== "/lesson.svg" && <span className="lntime">{clock(l.duration)}</span>}
      {progress[l.id]?.completed && (
        <span className="lndone">
          <Check size={14} strokeWidth={2.6} />
          {t("រៀនចប់", "Completed")}
        </span>
      )}
      {part > 0 && (
        <i className="lnpart">
          <i style={{ transform: `scaleX(${part})` }} />
        </i>
      )}
      {children}
    </span>
  );
}

/** One lesson of the library. The whole card opens it; `foot` holds the buttons of an administrator. */
export function LessonCard({ t, lesson: l, categories, progress, foot }: { t: T; lesson: Lesson; categories: Category[]; progress: Progress; foot?: ReactNode }) {
  const category = categories.find((c) => c.name === l.category);
  return (
    <article className="lncard" data-lesson={l.id}>
      <LessonPic t={t} lesson={l} progress={progress} />
      <div className="lntext">
        {l.category && <small className="lntag">{category ? categoryOf(t, category) : l.category}</small>}
        <h3>
          <a href={"#lessons/" + l.id}>{titleOf(t, l)}</a>
        </h3>
        {aboutOf(t, l) && <p>{aboutOf(t, l)}</p>}
      </div>
      {foot}
    </article>
  );
}

export function Featured({ t, lesson: l, progress }: { t: T; lesson: Lesson; progress: Progress }) {
  const started = watched(l, progress) > 0;
  return (
    <section className="lnpanel lnfeature" aria-label={t("មេរៀនណែនាំ", "Featured lesson")}>
      <LessonPic t={t} lesson={l} progress={progress} />
      <div>
        <h3>{titleOf(t, l)}</h3>
        {aboutOf(t, l) && <p>{aboutOf(t, l)}</p>}
        <a className="primary" href={"#lessons/" + l.id}>
          <Play size={17} fill="currentColor" />
          {started ? t("បន្តមើល", "Continue lesson") : t("មើលមេរៀន", "Watch lesson")}
        </a>
      </div>
    </section>
  );
}

/** What a guest is told instead of a figure: progress belongs to a website account, and MT5 has nothing to do with it. */
export const Invite = ({ t }: { t: T }) => (
  <>
    <p>
      {t(
        "ចូលគណនីគេហទំព័រ ដើម្បីរក្សាទុកវឌ្ឍនភាព។ អ្នកអាចមើលមេរៀនដោយមិនចាំបាច់ចូល ហើយមិនត្រូវការគណនី MT5 ទេ។",
        "Sign in to the website to save your progress. You can watch without signing in, and no MT5 account is needed.",
      )}
    </p>
    <a className="outline" href={SIGN_IN} target="_top">
      <LogIn size={17} />
      {t("ចូលគណនីដើម្បីរក្សាទុក", "Sign in to save progress")}
    </a>
  </>
);

export function ProgressCard({ t, lessons, progress, signedIn }: { t: T; lessons: Lesson[]; progress: Progress; signedIn: boolean }) {
  const { done, total, percent } = learned(lessons, progress);
  const name = t("វឌ្ឍនភាពការរៀនរបស់អ្នក", "Your learning progress");
  return (
    <section className="lnpanel lnprogress" aria-label={name}>
      <h3>{name}</h3>
      {!signedIn ? (
        <Invite t={t} />
      ) : (
        <>
          <div className="lncount">
            <span>
              <b>{t(`${done} / ${total}`, `${done} of ${total}`)}</b>
              <small>{t("មេរៀនបានរៀនចប់", "lessons completed")}</small>
            </span>
            <span className="lnpercent">{percent}%</span>
          </div>
          <div className="lnbar" role="progressbar" aria-label={name} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
            <i style={{ transform: `scaleX(${percent / 100})` }} />
          </div>
          <a className="lnmy" href="#lessons/my">
            <BookOpen size={20} />
            {t("ការរៀនរបស់ខ្ញុំ", "My learning")}
            <ChevronRight size={18} />
          </a>
        </>
      )}
    </section>
  );
}

/** Something is missing: said in words, with a way on. */
export const Nothing = ({ icon, title, text, children }: { icon: ReactNode; title: string; text?: string; children?: ReactNode }) => (
  <section className="lnpanel lnempty">
    {icon}
    <h3>{title}</h3>
    {text && <p>{text}</p>}
    {children}
  </section>
);

export const Retry = ({ t, again }: { t: T; again: () => void }) => (
  <button className="outline" onClick={again}>
    <RotateCcw size={16} />
    {t("ព្យាយាមម្ដងទៀត", "Try again")}
  </button>
);

/** The shape of the page while the first answer is on its way. */
export const LessonsWaiting = ({ t, watch }: { t: T; watch: boolean }) => (
  <div className="lnwait" role="status" aria-label={t("កំពុងផ្ទុក…", "Loading…")}>
    {watch ? (
      <>
        <i className="lnwaittitle" />
        <i className="lnwaitplayer" />
      </>
    ) : (
      <>
        <div className="lntop">
          <i className="lnwaitwide" />
          <i className="lnwaitside" />
        </div>
        <div className="lngrid">
          {[0, 1, 2].map((n) => (
            <i key={n} className="lnwaitcard" />
          ))}
        </div>
      </>
    )}
  </div>
);
