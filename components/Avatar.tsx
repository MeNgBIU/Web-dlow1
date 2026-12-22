"use client";
import { useState } from "react";
import { letterOf, PRESETS, type Avatar as Picture } from "@/lib/avatars";

/**
 * The picture of the signed-in person, everywhere on the website: header, menu, Settings, My account and the list of ready pictures.
 * Its size comes from CSS (`--size`). The name stands beside it or on its button, so the picture itself is silent for screen readers.
 */
export default function Avatar({ name, avatar, size }: { name: string; avatar: Picture; size?: number }) {
  const src = avatar.kind === "photo" ? "/api/account/avatar?v=" + avatar.v : avatar.kind === "preset" && !PRESETS.find((p) => p.id === avatar.id)?.letter ? `/avatars/${avatar.id}.svg` : "";
  const [broken, setBroken] = useState(""); // a photo that cannot be shown: the letter stands in for it
  const letter = !src || broken === src;
  return (
    <span className="avatar" data-look={letter ? (avatar.kind === "preset" ? avatar.id : "letter") : "picture"} style={size ? ({ "--size": size + "px" } as React.CSSProperties) : undefined} aria-hidden="true">
      {letter ? letterOf(name) : <img key={src} src={src} alt="" width={256} height={256} decoding="async" draggable={false} onError={() => setBroken(src)} />}
    </span>
  );
}
