"use client";
// The profile picture of My account: the round button, the list of ready pictures, choosing a file. The crop is in AvatarCrop.tsx.
import { Camera, Check, CircleAlert, CloudUpload } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { INITIALS, MAX_BYTES, photoType, PRESETS, sameAvatar, sizeProblem, TYPES, type Avatar as Picture, type Size } from "@/lib/avatars";
import type { Person } from "@/lib/data";
import Avatar from "./Avatar";
import AvatarCrop from "./AvatarCrop";
import { useMedia } from "./Parts";
import { Modal, Pop, Spinner, type T } from "./ui";

const URL_ = "/api/account/avatar";
/** What went wrong, in the words of the server ("too-large", …) or "network". */
export class Refused extends Error {}

export function pictureProblem(t: T, e: unknown) {
  const text: Record<string, string> = {
    "bad-type": t("សូមជ្រើសរូប JPG, PNG ឬ WebP។", "Choose a JPG, PNG or WebP picture."),
    "too-large": t("រូបនេះធំជាង 5 MB។ សូមជ្រើសរូបតូចជាងនេះ។", "This picture is larger than 5 MB. Choose a smaller one."),
    "too-small": t("រូបនេះតូចពេក។ ត្រូវមានយ៉ាងតិច 64 × 64 ភីកសែល។", "This picture is too small. It needs at least 64 × 64 pixels."),
    "too-many-pixels": t("រូបនេះមានភីកសែលច្រើនពេក។ សូមជ្រើសរូបតូចជាងនេះ។", "This picture has too many pixels. Choose a smaller one."),
    unreadable: t("មិនអាចអានរូបនេះបានទេ។ វាអាចខូច។", "This picture could not be read. The file may be damaged."),
    unavailable: t("ការផ្ទុករូបមិនទាន់ប្រើបាននៅទីនេះទេ។ សូមជ្រើសរូបដែលមានស្រាប់។", "Uploading is not available here. Choose one of the ready pictures."),
    "too-many": t("ប្ដូរច្រើនដងពេក។ សូមរង់ចាំ 10 នាទី។", "Too many changes. Please wait 10 minutes."),
    network: t("គេហទំព័រមិនឆ្លើយតប។ សូមពិនិត្យ Internet ហើយព្យាយាមម្ដងទៀត។", "The website does not answer. Check your connection and try again."),
    "sign-in required": t("ការចូលគណនីបានផុតកំណត់។ សូមចូលម្ដងទៀត។", "Your sign-in has ended. Please sign in again."),
    "other-account": t("គណនីផ្សេងបានចូលក្នុង Browser នេះ។ សូមផ្ទុកទំព័រឡើងវិញ។", "Another account has signed in in this browser. Please reload the page."),
  };
  return text[e instanceof Refused ? e.message : ""] ?? t("មិនអាចរក្សាទុកបានទេ។ សូមព្យាយាមម្ដងទៀត។", "It could not be saved. Please try again.");
}

/** A photo with its progress (fetch cannot tell how much was sent), or a ready picture. */
function put(method: string, workspace: string, body: Blob | string | null, progress?: (part: number) => void, signal?: AbortSignal) {
  return new Promise<Picture>((ok, no) => {
    const x = new XMLHttpRequest();
    x.open(method, URL_);
    x.timeout = 60e3;
    x.setRequestHeader("X-Angkor", "account");
    x.setRequestHeader("X-Workspace", workspace);
    if (typeof body === "string") x.setRequestHeader("Content-Type", "application/json");
    x.upload.onprogress = (e) => e.lengthComputable && progress?.(e.loaded / e.total);
    x.onload = () => {
      let j: any = null;
      try {
        j = JSON.parse(x.responseText);
      } catch {}
      x.status === 200 && j?.avatar ? ok(j.avatar) : no(new Refused(j?.error));
    };
    x.onerror = x.ontimeout = x.onabort = () => no(new Refused("network"));
    signal?.addEventListener("abort", () => x.abort());
    x.send(body); // a Blob sends its own type along
  });
}

type Chosen = { url: string; size: Size };
/** Everything that can be known about a file before it is sent. The server checks all of it again. */
async function look(file: File): Promise<Chosen> {
  if (file.size > MAX_BYTES) throw new Refused("too-large");
  const type = photoType(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
  if (!type || (file.type && !(TYPES as readonly string[]).includes(file.type))) throw new Refused("bad-type");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => Promise.reject(new Refused("unreadable")));
    const size = { width: img.naturalWidth, height: img.naturalHeight };
    const problem = sizeProblem(size.width, size.height);
    if (problem) throw new Refused(problem);
    return { url, size };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

/** The round picture with its camera, "Change photo", and what opens from them. `saved` gets the new picture after the server has stored it. */
export default function AvatarPicker({ t, person, workspace, saved, recheck }: { t: T; person: Person; workspace: string; saved: (a: Picture) => void; recheck: () => void }) {
  const [draft, setDraft] = useState<Picture | null>(null); // chosen but not confirmed; null: closed
  const [photo, setPhoto] = useState<Chosen | null>(null);
  const [note, setNote] = useState("");
  const phone = useMedia("(max-width: 760px)");
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const title = useId();
  const open = draft !== null;
  const close = () => {
    setDraft(null);
    button.current?.focus({ preventScroll: true });
  };
  const start = () => {
    setNote("");
    setDraft(open ? null : person.avatar);
  };
  const drop = () => {
    if (photo) URL.revokeObjectURL(photo.url);
    setPhoto(null);
    button.current?.focus({ preventScroll: true });
  };
  const keep = (a: Picture) => {
    saved(a);
    setNote(a.kind === "initials" ? t("បានដករូបចេញ។", "Picture removed.") : t("បានរក្សាទុករូបប្រវត្តិរូប។", "Profile picture saved."));
  };
  // A press beside the popover closes it, and nothing has changed. A sheet has its own way.
  useEffect(() => {
    if (!open || phone) return;
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setDraft(null);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, phone]);
  // A file that misses the popover must not replace the whole page.
  useEffect(() => {
    if (!open) return;
    const stay = (e: DragEvent) => e.preventDefault();
    window.addEventListener("dragover", stay);
    window.addEventListener("drop", stay);
    return () => {
      window.removeEventListener("dragover", stay);
      window.removeEventListener("drop", stay);
    };
  }, [open]);
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(""), 6000);
    return () => clearTimeout(id);
  }, [note]);

  const heading = t("រូបប្រវត្តិរូប", "Profile picture");
  const chooser = open && (
    <Chooser
      t={t}
      person={person}
      workspace={workspace}
      draft={draft}
      setDraft={setDraft}
      preview={phone}
      pick={(p) => {
        setDraft(null);
        setPhoto(p);
      }}
      done={(a) => {
        if (a) keep(a);
        close();
      }}
      cancel={close}
    />
  );
  return (
    <div className="ac-photo" ref={box}>
      <button type="button" className="ac-pic" aria-haspopup="dialog" aria-expanded={open} aria-label={t("ប្ដូររូបប្រវត្តិរូប", "Change profile picture")} onClick={start}>
        <Avatar name={person.name} avatar={draft ?? person.avatar} />
        <i aria-hidden="true">
          <Camera />
        </i>
      </button>
      <button type="button" className="ac-change" ref={button} aria-haspopup="dialog" aria-expanded={open} onClick={start}>
        {t("ប្ដូររូប", "Change photo")}
      </button>
      <p className="ac-said" role="status">
        {note && (
          <>
            <Check size={15} aria-hidden="true" /> {note}
          </>
        )}
      </p>
      {open &&
        (phone ? (
          <Modal title={heading} close={close} sheet>
            {chooser}
          </Modal>
        ) : (
          <Pop
            className="ac-pop"
            role="dialog"
            aria-labelledby={title}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                close();
              } else if (e.key === "Tab") {
                // The Tab key goes round inside, as in the dialogs of this website.
                const all = [...e.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled)")].filter((x) => x.tabIndex >= 0);
                const last = e.shiftKey ? all[0] : all[all.length - 1];
                if (document.activeElement !== last) return;
                e.preventDefault();
                (e.shiftKey ? all[all.length - 1] : all[0]).focus();
              }
            }}
          >
            <h3 id={title}>{heading}</h3>
            {chooser}
          </Pop>
        ))}
      {photo && (
        <AvatarCrop
          t={t}
          file={photo.url}
          photo={photo.size}
          problem={(e) => pictureProblem(t, e)}
          send={(b, progress, signal) => put("POST", workspace, b, progress, signal)}
          done={(a) => {
            keep(a);
            drop();
          }}
          close={() => {
            drop();
            recheck(); // stopped while it was being sent: the server may have finished already
          }}
        />
      )}
    </div>
  );
}

function Chooser({
  t,
  person,
  workspace,
  draft,
  setDraft,
  preview,
  pick,
  done,
  cancel,
}: {
  t: T;
  person: Person;
  workspace: string;
  draft: Picture;
  setDraft: (a: Picture) => void;
  /** On a phone the sheet covers the page, so it shows the choice itself. */
  preview: boolean;
  pick: (p: Chosen) => void;
  /** null: the choice is the picture the person has already. */
  done: (a: Picture | null) => void;
  cancel: () => void;
}) {
  const [wrong, setWrong] = useState("");
  const [busy, setBusy] = useState<"" | "file" | "save">("");
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    first.current?.focus({ preventScroll: true });
    grid.current?.closest(".ac-pop")?.scrollIntoView({ block: "nearest" });
    return () => void (alive.current = false);
  }, []);
  const mine = person.avatar.kind === "photo" ? person.avatar : null;
  const tiles: { avatar: Picture; label: string }[] = [
    ...(mine ? [{ avatar: mine, label: t("រូបថតបច្ចុប្បន្ន", "Your current photo") }] : []),
    { avatar: INITIALS, label: t("អក្សរ ពណ៌ខៀវ", "Letter, blue") },
    ...PRESETS.map((p) => ({ avatar: { kind: "preset" as const, id: p.id }, label: t(p.km, p.en) })),
  ];
  const at = Math.max(0, tiles.findIndex((x) => sameAvatar(x.avatar, draft)));
  const removing = person.avatar.kind !== "initials" && draft.kind === "initials";

  async function take(files: FileList | null | undefined) {
    const file = files?.[0];
    if (!file || busy) return;
    setWrong("");
    setBusy("file");
    try {
      const chosen = await look(file);
      if (alive.current) pick(chosen);
      else URL.revokeObjectURL(chosen.url);
    } catch (e) {
      if (!alive.current) return;
      setWrong(pictureProblem(t, e));
      setBusy("");
    }
  }
  async function confirm() {
    if (busy) return;
    if (sameAvatar(draft, person.avatar)) return done(null);
    setWrong("");
    setBusy("save");
    try {
      done(await (draft.kind === "preset" ? put("PUT", workspace, JSON.stringify({ preset: draft.id })) : put("DELETE", workspace, null)));
    } catch (e) {
      if (!alive.current) return;
      setWrong(pictureProblem(t, e));
      setBusy("");
    }
  }
  function keys(e: React.KeyboardEvent) {
    const columns = getComputedStyle(grid.current!).gridTemplateColumns.split(" ").length;
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, ArrowUp: at - columns, ArrowDown: at + columns, Home: 0, End: tiles.length - 1 }[e.key];
    if (to === undefined || busy) return;
    e.preventDefault();
    if (!tiles[to]) return;
    setDraft(tiles[to].avatar);
    grid.current!.querySelectorAll<HTMLElement>("[role=radio]")[to].focus();
  }
  return (
    <div className="ac-choose">
      {preview && (
        <div className="ac-preview">
          <Avatar name={person.name} avatar={draft} />
        </div>
      )}
      <div
        className={"ac-drop" + (over ? " over" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files);
        }}
      >
        <button type="button" ref={first} className="ac-upload" disabled={!!busy} aria-busy={busy === "file"} aria-describedby="ac-rules" onClick={() => input.current?.click()}>
          {busy === "file" ? <Spinner /> : <CloudUpload size={20} aria-hidden="true" />}
          {t("ផ្ទុករូបថតឡើង", "Upload photo")}
        </button>
        <small id="ac-rules">
          {t("JPG, PNG ឬ WebP មិនលើស 5 MB", "JPG, PNG or WebP, up to 5 MB")}
          <span className="ac-hover">{t(" · ឬទម្លាក់រូបនៅទីនេះ", " · or drop it here")}</span>
        </small>
        <input
          ref={input}
          type="file"
          hidden
          accept={TYPES.join(",")}
          onChange={(e) => {
            take(e.target.files);
            e.target.value = ""; // the same file can be chosen again
          }}
        />
      </div>
      <h4 id="ac-ready">{t("ជ្រើសរូបតំណាង", "Choose an avatar")}</h4>
      <div className="ac-grid" role="radiogroup" aria-labelledby="ac-ready" ref={grid} onKeyDown={keys}>
        {tiles.map((x, i) => (
          <button
            key={x.avatar.kind === "preset" ? x.avatar.id : x.avatar.kind}
            type="button"
            role="radio"
            aria-checked={i === at}
            tabIndex={i === at ? 0 : -1}
            aria-label={x.label}
            title={x.label}
            disabled={busy === "save"}
            onClick={() => {
              setWrong("");
              setDraft(x.avatar);
            }}
          >
            <Avatar name={person.name} avatar={x.avatar} />
            {i === at && (
              <i aria-hidden="true">
                <Check />
              </i>
            )}
          </button>
        ))}
      </div>
      {wrong ? (
        <p className="ac-msg bad" role="alert">
          <CircleAlert size={18} aria-hidden="true" />
          <span>{wrong}</span>
        </p>
      ) : (
        removing && <p className="ac-msg">{t("ចុច «រួចរាល់» ដើម្បីដករូបចេញ ហើយប្រើអក្សរនៃឈ្មោះវិញ។", "Press Done to remove your picture and use the letter of your name again.")}</p>
      )}
      <div className="ac-foot">
        <button type="button" className="ac-remove" disabled={!!busy || person.avatar.kind === "initials"} onClick={() => setDraft(INITIALS)}>
          {t("ដករូបចេញ", "Remove photo")}
        </button>
        <button type="button" className="ac-cancel" onClick={cancel}>
          {t("បោះបង់", "Cancel")}
        </button>
        <button type="button" className="primary" disabled={!!busy} aria-busy={busy === "save"} onClick={confirm}>
          {busy === "save" && <Spinner />}
          {t("រួចរាល់", "Done")}
        </button>
      </div>
    </div>
  );
}
