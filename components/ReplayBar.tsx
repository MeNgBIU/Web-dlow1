"use client";
// The controls of Bar Replay, in the place of the row below the chart. An analysis tool: nothing here can send an order.
import { CalendarClock, Link2, Pause, Play, Radio, RotateCcw, StepBack, StepForward, TriangleAlert, Unlink2, X } from "lucide-react";
import { useState } from "react";
import type { Tf } from "@/lib/market/candles";
import { SPEEDS, type Replay } from "@/lib/replay";
import { useMedia } from "./Parts";
import { Modal, Spinner, type T } from "./ui";
import { useReplay } from "./useReplay";

const iso = (seconds: number) => new Date(seconds * 1e3).toISOString();

/** `shift`: hours from the trade server's clock, on which candles are counted, to the clock that the chart shows. */
function Moment({ t, at, shift, zone, button, quiet, done }: { t: T; at: number | null; shift: number; zone: string; button: string; quiet?: boolean; done: (at: number) => void }) {
  const [text, setText] = useState(at === null ? "" : iso(at + shift * 3600).slice(0, 16));
  const wanted = Date.parse(text + "Z") / 1e3 - shift * 3600;
  const name = `${t("ថ្ងៃ និងម៉ោង", "Date and time")} (${zone})`;
  return (
    <form
      className="moment"
      onSubmit={(e) => {
        e.preventDefault();
        if (Number.isFinite(wanted)) done(wanted);
      }}
    >
      <label>
        {!quiet && name}
        <input type="datetime-local" aria-label={name} required value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <button className="primary" disabled={!Number.isFinite(wanted)}>
        {button}
      </button>
    </form>
  );
}

type Props = {
  t: T;
  replay: Replay;
  shift: number;
  zone: string;
  frames: Tf[]; // of the charts that follow this clock, the smallest first
  many: boolean; // there are several charts
  synced: boolean;
  setSynced: (on: boolean) => void;
  speed: (n: number) => void;
  step: (tf: Tf | "auto") => void;
  leave: (live: boolean) => void;
};
export function ReplayBar({ t, replay, shift, zone, frames, many, synced, setSynced, speed, step, leave }: Props) {
  const s = useReplay(replay, (x) => x)!;
  const [jump, setJump] = useState(false);
  const phone = useMedia("(max-width: 760px)");
  const moment = (at: number) => iso(at + shift * 3600).slice(0, 16).replace("T", " ");
  const choosing = s.at === null;
  const sync = many && (
    <button type="button" className={"ic" + (synced ? " chosen" : "")} aria-pressed={synced} title={t("ក្រាហ្វទាំងអស់ប្រើនាឡិកា Replay តែមួយ", "All charts follow one replay clock")} aria-label={t("ក្រាហ្វទាំងអស់ប្រើនាឡិកា Replay តែមួយ", "All charts follow one replay clock")} onClick={() => setSynced(!synced)}>
      {synced ? <Link2 /> : <Unlink2 />}
    </button>
  );
  const exit = (
    <button type="button" className="ic" title={t("ចេញពី Replay", "Exit replay")} aria-label={t("ចេញពី Replay", "Exit replay")} onClick={() => leave(false)}>
      <X />
    </button>
  );
  return (
    <div className="replay" role="toolbar" aria-label="Bar Replay">
      {s.problem && (
        <div className="replaynote" role="alert">
          <TriangleAlert size={16} />
          <span>
            {s.problem.kind === "empty" && t("មិនមានទៀនសម្រាប់គូ និង Timeframe នេះនៅពេលនេះទេ។", "There are no candles of this symbol and timeframe right now.")}
            {s.problem.kind === "late" && t("ប្រវត្តិតម្លៃមិនទាន់មកដល់ទេ។ សូមពិនិត្យការភ្ជាប់ រួចសាកម្ដងទៀត។", "The price history did not arrive. Check the connection and try again.")}
            {s.problem.kind === "old" && t("មិនមានទិន្នន័យប្រវត្តិដល់ពេលនោះទេ។ ចាស់បំផុតគឺ", "There is no history that far back. The oldest moment is") + " " + moment(s.problem.oldest!) + " " + zone}
          </span>
          {s.problem.oldest !== null && (
            <button type="button" className="btn-flat" onClick={() => replay.seek(s.problem!.oldest!, choosing)}>
              {t("ទៅទីនោះ", "Go there")}
            </button>
          )}
          <button type="button" className="ic" aria-label={t("បិទសារ", "Close the message")} onClick={() => replay.dismiss()}>
            <X size={16} />
          </button>
        </div>
      )}
      <div className={"replayrow" + (many && !choosing ? " many" : "")}>
        <span className="replaymark">REPLAY</span>
        {choosing ? (
          <>
            <span className="replayhint" role="status">
              {s.waiting ? (
                <>
                  <Spinner /> {t("កំពុងទាញទៀនចាស់ៗ…", "Loading older candles…")}
                </>
              ) : (
                t("ចុចលើទៀនដែលត្រូវចាប់ផ្ដើម ឬជ្រើសថ្ងៃ និងម៉ោង", "Click the candle to start from, or choose a date and time") + ` (${zone})`
              )}
            </span>
            <Moment t={t} at={null} shift={shift} zone={zone} quiet button={t("ចាប់ផ្ដើម", "Start")} done={(at) => replay.seek(at, true)} />
            <div className="grow" />
            {sync}
            {exit}
          </>
        ) : (
          <>
            <div className="replaykeys">
              <button type="button" className="ic" title={t("ចាប់ផ្ដើមឡើងវិញ", "Restart")} aria-label={t("ចាប់ផ្ដើមឡើងវិញ", "Restart")} onClick={() => replay.restart()}>
                <RotateCcw />
              </button>
              <button type="button" className="ic" title={t("ទៀនមុន", "Previous candle")} aria-label={t("ទៀនមុន", "Previous candle")} onClick={() => replay.previous()}>
                <StepBack />
              </button>
              <button type="button" className="ic replayplay" disabled={s.ended} title={s.playing ? t("ផ្អាក", "Pause") : t("លេង", "Play")} aria-label={s.playing ? t("ផ្អាក", "Pause") : t("លេង", "Play")} onClick={() => (s.playing ? replay.pause() : replay.play())}>
                {s.playing ? <Pause /> : <Play />}
              </button>
              <button
                type="button"
                className="ic"
                disabled={s.ended || s.waiting}
                title={t("ទៀនបន្ទាប់", "Next candle")}
                aria-label={t("ទៀនបន្ទាប់", "Next candle")}
                onClick={() => {
                  replay.pause();
                  replay.next();
                }}
              >
                <StepForward />
              </button>
              <select value={s.speed} aria-label={t("ល្បឿន", "Speed")} title={t("ល្បឿន (ទៀនក្នុងមួយវិនាទី)", "Speed (candles in a second)")} onChange={(e) => speed(+e.target.value)}>
                {SPEEDS.map((n) => (
                  <option key={n} value={n}>
                    {n}x
                  </option>
                ))}
              </select>
              {frames.length > 1 && (
                <select value={frames.includes(s.step as Tf) ? s.step : "auto"} aria-label={t("មួយជំហាន", "Step")} title={t("ទៀនរបស់ Timeframe ណា ដែលមួយជំហានដើរតាម", "The timeframe whose candles one step follows")} onChange={(e) => step(e.target.value as Tf | "auto")}>
                  <option value="auto">{phone ? "Auto" : `${t("ស្វ័យប្រវត្តិ", "Auto")} (${frames[0]})`}</option>
                  {frames.map((tf) => (
                    <option key={tf} value={tf}>
                      {tf}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <button type="button" className="replayclock" title={t("ទៅថ្ងៃ និងម៉ោងផ្សេង", "Go to another date and time")} onClick={() => setJump(true)}>
              <CalendarClock size={17} />
              <span>
                {moment(s.at!)}
                <small> {zone}</small>
              </span>
            </button>
            {(s.waiting || s.ended) && (
              <span className="replayhint" role="status">
                {s.waiting ? <Spinner /> : t("ចប់ប្រវត្តិទិន្នន័យ", "End of the history")}
              </span>
            )}
            <div className="grow" />
            {sync}
            <button type="button" className="btn-flat replaylive" title={t("ត្រឡប់ទៅទីផ្សារផ្ទាល់", "Return to the live market")} aria-label={t("ត្រឡប់ទៅទីផ្សារផ្ទាល់", "Return to the live market")} onClick={() => leave(true)}>
              <Radio size={17} />
              <span>{t("ផ្ទាល់", "Live")}</span>
            </button>
            {exit}
          </>
        )}
      </div>
      {jump && (
        <Modal title={t("ទៅថ្ងៃ និងម៉ោង", "Go to date and time")} close={() => setJump(false)}>
          <Moment
            t={t}
            at={s.at}
            shift={shift}
            zone={zone}
            button={t("ទៅ", "Go")}
            done={(at) => {
              setJump(false);
              replay.pause();
              replay.seek(at);
            }}
          />
          <p className="muted">{t("ទៀនចុងក្រោយដែលបានបិទនៅម៉ោងនោះ នឹងនៅខាងស្ដាំបំផុត។", "The last candle that had closed by then is the newest one on the chart.")}</p>
        </Modal>
      )}
    </div>
  );
}
