// Draws the ready profile pictures of public/avatars. All of them are our own simple shapes: no face of a real person, no known character,
// nothing taken from another site. Run: node tools/avatars/make.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const out = path.join(import.meta.dirname, "..", "..", "public", "avatars");
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">${body.replace(/\n\s*/g, "")}</svg>\n`;
const back = (c) => `<path fill="${c}" d="M0 0h96v96H0z"/>`;

const icon = (bg, c) => svg(`${back(bg)}
  <circle cx="48" cy="37" r="12.5" fill="none" stroke="${c}" stroke-width="5"/>
  <path fill="${c}" d="M23 77c0-13 10-21 25-21s25 8 25 21z"/>`);

/** Shoulders, neck, ears and head are the same for everyone; hair, clothes and colours differ. */
const person = ({ bg, skin, shade, top, collar = "", behind = "", hair, front = "", ears = true }) => svg(`${back(bg)}${behind}
  <path fill="${top}" d="M13 96c1-19 14-27 35-27s34 8 35 27z"/>${collar}
  <path fill="${shade}" d="M40 57h16v13c0 5-3.500 8-8 8s-8-3-8-8z"/>
  ${ears ? `<circle cx="32" cy="45" r="4" fill="${shade}"/><circle cx="64" cy="45" r="4" fill="${shade}"/>` : ""}
  <path fill="${skin}" d="M32.500 38c0-10 6-16 15.500-16s15.500 6 15.500 16v7c0 11-7 19-15.500 19s-15.500-8-15.500-19z"/>${hair}${front}`);

const DARK = "#1f2430";
const BROWN = "#4a2f27";
const pictures = {
  "icon-purple": icon("#e2dcfd", "#4c32c9"),
  "icon-teal": icon("#cdeeed", "#0b6f75"),
  "icon-gray": icon("#e2e7ee", "#475569"),
  "woman-long": person({
    bg: "#fcd3bd", skin: "#f6c6a6", shade: "#e6aa86", top: "#f58a1f", ears: false,
    behind: `<path fill="${DARK}" d="M25 40c0-15 9-25 23-25s23 10 23 25l3 32c-7 5-16 6-26 6s-19-1-26-6z"/>`,
    hair: `<path fill="${DARK}" d="M31 45c-2-17 5-26 17-26s19 9 17 26c-3-4-5-8-6-13-8 1-16-1-20-4-1 7-4 13-8 17z"/>`,
  }),
  "woman-bun": person({
    bg: "#c9ece6", skin: "#e8b48e", shade: "#d1976f", top: "#6d4bd8",
    collar: `<path fill="#fff" opacity=".9" d="M36 71c3 7 7 10 12 10s9-3 12-10l-4-1.500c-1 4-4 6-8 6s-7-2-8-6z"/>`,
    behind: `<circle cx="48" cy="15" r="9.500" fill="${BROWN}"/>`,
    hair: `<path fill="${BROWN}" d="M30.500 43C28 27 36 18.500 48 18.500S68 27 65.500 43c-1-7-4-11-8-14-6 1-13 1-19 0-4 3-7 7-8 14z"/>`,
    front: `<circle cx="32" cy="51.500" r="2" fill="#f5b820"/><circle cx="64" cy="51.500" r="2" fill="#f5b820"/>`,
  }),
  "woman-scarf": person({
    bg: "#d6e4fd", skin: "#f1c3a0", shade: "#24408e", top: "#2f55b8", ears: false,
    behind: `<path fill="#24408e" d="M24 44c0-18 9-29 24-29s24 11 24 29c0 12 3 20 6 27-8 8-18 11-30 11s-22-3-30-11c3-7 6-15 6-27z"/>`,
    hair: `<path fill="#3563cf" d="M48 17c14 0 21 10 21 26 0 14-8 26-21 26S27 57 27 43c0-16 7-26 21-26zm0 9c-9 0-14 6-14 16 0 11 6 19 14 19s14-8 14-19c0-10-5-16-14-16z"/>`,
    front: `<path fill="#4a79e6" d="M30 57c6 9 20 14 36 12-6 6-14 8-21 7-8-2-13-9-15-19z"/>`,
  }),
  "man-short": person({
    bg: "#c6ecd5", skin: "#f3c4a2", shade: "#dfa47e", top: "#12936f",
    collar: `<path fill="#fff" d="M38 70c2 6 5 9 10 9s8-3 10-9l3 1c-2 8-6 12-13 12s-11-4-13-12z"/>`,
    hair: `<path fill="${DARK}" d="M31 41c-3-6-2-13 3-16 2-6 9-8 16-7 9 0 16 5 16 13 0 4-1 7-2 10-1-5-3-8-6-10-8 1-15 0-20-2-3 3-6 6-7 12z"/>`,
  }),
  "man-glasses": person({
    bg: "#cfe0ff", skin: "#dba079", shade: "#c08560", top: "#1e3a6e",
    collar: `<path fill="#fff" d="m37 70 11 12-7 6-8-16zm22 0L48 82l7 6 8-16z"/><path fill="#1854ff" d="m48 82 4 4-2 10h-4l-2-10z"/>`,
    hair: `<path fill="${BROWN}" d="M31 42c-2-14 4-24 17-24 7 0 12 2 15 6 4 4 4 11 2 18-1-4-2-8-3-10-5-2-9-4-12-7-5 5-11 7-16 8-1 2-2 5-3 9z"/>`,
    front: `<g fill="none" stroke="#14213d" stroke-width="2.200"><circle cx="40.500" cy="45" r="5.800"/><circle cx="55.500" cy="45" r="5.800"/><path d="M46.300 44.500q1.700-1.400 3.400 0M34.700 44l-3-.8M61.300 44l3-.8"/></g>`,
  }),
  "man-beard": person({
    bg: "#e1e6ed", skin: "#eab792", shade: "#d0956d", top: "#e2711d",
    collar: `<path fill="#c25a10" d="M35 70c2 9 6 13 13 13s11-4 13-13l5 2c-2 11-8 17-18 17s-16-6-18-17z"/>`,
    hair: `<path fill="#33261f" d="M31 40c-3-12 4-22 17-22s20 10 17 22c-1-3-2-5-4-7-8-3-18-3-26 0-2 2-3 4-4 7z"/>`,
    front: `<path fill="#33261f" d="M32.500 42c1 5 3 8 6 9 6-2 13-2 19 0 3-1 5-4 6-9v5c0 12-7 20-15.500 20S32.500 59 32.500 47zM42 56.500c2 2.500 10 2.500 12 0-3-1.500-9-1.500-12 0z"/>`,
  }),
  "shape-circles": svg(`${back("#13294f")}<circle cx="37" cy="41" r="21" fill="#2f6df0"/><circle cx="60" cy="41" r="21" fill="#38bdf8" opacity=".78"/><circle cx="48.500" cy="60" r="21" fill="#a5b4fc" opacity=".78"/>`),
  "shape-peaks": svg(`${back("#ffe3c2")}<path fill="#f59331" d="M6 80 38 28l32 52z"/><path fill="#d9600f" d="m36 80 25-40 27 40z"/><path fill="#fff" opacity=".85" d="m38 28 8.600 14-8.600 6-8.600-6z"/><circle cx="70" cy="25" r="8" fill="#fbbf24"/>`),
  "shape-waves": svg(`${back("#d2f1df")}<path fill="#6fd0a0" d="M0 40c16-14 32-14 48 0s32 14 48 0v56H0z"/><path fill="#24a673" d="M0 56c16-14 32-14 48 0s32 14 48 0v40H0z"/><path fill="#0c7a56" d="M0 73c16-14 32-14 48 0s32 14 48 0v23H0z"/>`),
};
mkdirSync(out, { recursive: true });
for (const [name, text] of Object.entries(pictures)) writeFileSync(path.join(out, name + ".svg"), text.replace(/\.(\d)00\b/g, ".$1").replace(/>\s+</g, "><"));
console.log(Object.keys(pictures).length + " pictures in " + out);
