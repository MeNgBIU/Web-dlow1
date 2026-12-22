"use client";
import { CircleAlert, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cropSide, firstCrop, fitCrop, MAX_ZOOM, type Avatar, type Crop, type Size } from "@/lib/avatars";
import { Modal, Spinner, type T } from "./ui";

const OUT = 512; // what is sent; the server makes 256 x 256 of it

/** The part of the photo that is chosen, as a picture that fills its box. */
function Part({ src, photo, crop }: { src: string; photo: Size; crop: Crop }) {
  const side = cropSide(photo, crop.zoom);
  const pc = (v: number) => (v / side) * 100 + "%";
  return <img src={src} alt="" draggable={false} style={{ width: pc(photo.width), height: pc(photo.height), left: pc(side / 2 - crop.x), top: pc(side / 2 - crop.y) }} />;
}

/** The square as a file. The browser that cannot write WebP (Safari) gives a PNG, which the server takes as well. */
async function cut(src: string, photo: Size, crop: Crop): Promise<Blob> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = OUT;
  const c = canvas.getContext("2d")!;
  c.imageSmoothingQuality = "high";
  const side = cropSide(photo, crop.zoom);
  c.drawImage(img, crop.x - side / 2, crop.y - side / 2, side, side, 0, 0, OUT, OUT);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(Error("no picture"))), "image/webp", 0.92));
}

/** Zoom and place a photo, see the round result, then save it. Nothing leaves the browser before "Save photo" is pressed. */
export default function AvatarCrop({
  t,
  file,
  photo,
  send,
  problem,
  done,
  close,
}: {
  t: T;
  /** An object URL of the chosen file. */
  file: string;
  photo: Size;
  send: (b: Blob, progress: (part: number) => void, signal: AbortSignal) => Promise<Avatar>;
  problem: (e: unknown) => string;
  done: (a: Avatar) => void;
  close: () => void;
}) {
  const [crop, setCrop] = useState(() => firstCrop(photo));
  const [part, setPart] = useState<number | null>(null); // how much was sent; null: nothing is being sent
  const [wrong, setWrong] = useState("");
  const stage = useRef<HTMLDivElement>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const stop = useRef<AbortController | null>(null);
  const busy = part !== null;
  const change = (f: (c: Crop) => Crop) => setCrop((c) => fitCrop(photo, f(c)));
  /** Pixels of the photo in one pixel of the screen. */
  const perPixel = (c: Crop) => cropSide(photo, c.zoom) / stage.current!.clientWidth;

  useEffect(() => () => stop.current?.abort(), []);
  // The wheel zooms. React listens passively, so the page behind would scroll along.
  useEffect(() => {
    const el = stage.current!;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!stop.current) change((c) => ({ ...c, zoom: c.zoom * Math.exp(-e.deltaY / 500) }));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  function move(e: React.PointerEvent) {
    const all = fingers.current;
    const before = all.get(e.pointerId);
    if (!before || busy) return;
    const now = { x: e.clientX, y: e.clientY };
    const other = [...all].find(([id]) => id !== e.pointerId)?.[1];
    all.set(e.pointerId, now);
    const far = (p: typeof now) => Math.hypot(p.x - other!.x, p.y - other!.y);
    const zoom = other ? far(now) / Math.max(far(before), 1) : 1;
    const share = other ? 0.5 : 1; // two fingers: each moves the photo by half
    change((c) => ({ zoom: c.zoom * zoom, x: c.x - (now.x - before.x) * perPixel(c) * share, y: c.y - (now.y - before.y) * perPixel(c) * share }));
  }
  const lift = (e: React.PointerEvent) => void fingers.current.delete(e.pointerId);
  function keys(e: React.KeyboardEvent) {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const zoom = { "+": 1.1, "=": 1.1, "-": 1 / 1.1 }[e.key];
    if (busy || (!way && !zoom)) return;
    e.preventDefault();
    change((c) => (way ? { ...c, x: c.x + way[0] * cropSide(photo, c.zoom) * 0.03, y: c.y + way[1] * cropSide(photo, c.zoom) * 0.03 } : { ...c, zoom: c.zoom * zoom! }));
  }
  async function save() {
    if (stop.current) return; // two presses in one moment
    const mine = (stop.current = new AbortController());
    setWrong("");
    setPart(0);
    try {
      const saved = await send(await cut(file, photo, crop), setPart, mine.signal);
      if (!mine.signal.aborted) done(saved);
    } catch (e) {
      if (mine.signal.aborted) return;
      stop.current = null;
      setPart(null);
      setWrong(problem(e));
    }
  }
  const zoomText = t("ពង្រីក", "Zoom");
  return (
    <Modal title={t("កាត់រូបថត", "Crop your photo")} close={close}>
      <div className="ac-crop">
        <div
          className="ac-stage"
          ref={stage}
          tabIndex={0}
          role="application"
          aria-label={t("ទីតាំងរូបថត។ ប្រើគ្រាប់ចុចព្រួញដើម្បីរំកិល និង + ឬ − ដើម្បីពង្រីក។", "Position of the photo. Arrow keys move it, + and − zoom.")}
          onKeyDown={keys}
          onPointerDown={(e) => {
            if (fingers.current.size > 1 || (e.pointerType === "mouse" && e.button)) return;
            fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={move}
          onPointerUp={lift}
          onPointerCancel={lift}
          onLostPointerCapture={lift}
        >
          <Part src={file} photo={photo} crop={crop} />
          <i aria-hidden="true" />
        </div>
        <p className="ac-tip">{t("អូសដើម្បីដាក់ទីតាំង ហើយពង្រីកតាមចិត្ត។", "Drag to place the photo, and zoom as you like.")}</p>
        <div className="ac-zoom">
          <button type="button" className="ic" aria-label={t("បង្រួម", "Zoom out")} disabled={busy || crop.zoom <= 1} onClick={() => change((c) => ({ ...c, zoom: c.zoom / 1.25 }))}>
            <ZoomOut />
          </button>
          <input type="range" min={1} max={MAX_ZOOM} step={0.01} value={crop.zoom} disabled={busy} aria-label={zoomText} aria-valuetext={Math.round(crop.zoom * 100) + "%"} onChange={(e) => change((c) => ({ ...c, zoom: +e.target.value }))} />
          <button type="button" className="ic" aria-label={t("ពង្រីក", "Zoom in")} disabled={busy || crop.zoom >= MAX_ZOOM} onClick={() => change((c) => ({ ...c, zoom: c.zoom * 1.25 }))}>
            <ZoomIn />
          </button>
          <span className="ac-mini" aria-hidden="true">
            <Part src={file} photo={photo} crop={crop} />
          </span>
        </div>
        {busy && (
          <div className="ac-progress" role="progressbar" aria-label={t("កំពុងផ្ញើរូបថត", "Sending the photo")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}>
            <i style={{ transform: `scaleX(${part})` }} />
          </div>
        )}
        {wrong && (
          <p className="ac-msg bad" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>
              {wrong} {t("រូបបច្ចុប្បន្នរបស់អ្នកមិនបានប្ដូរទេ។", "Your current picture has not changed.")}
            </span>
          </p>
        )}
        <div className="ac-acts">
          <button type="button" className="outline" onClick={close}>
            {t("បោះបង់", "Cancel")}
          </button>
          <button type="button" className="primary" disabled={busy} aria-busy={busy} onClick={save}>
            {busy && <Spinner />}
            {busy ? t("កំពុងរក្សាទុក…", "Saving…") : t("រក្សាទុករូបថត", "Save photo")}
          </button>
        </div>
      </div>
    </Modal>
  );
}
