// One small picture for each drawing tool, all in the same hand: thin lines, small rings where its points are. Our own drawings.
import { Brush, Highlighter, Ruler, Square, Type } from "lucide-react";
import type { ReactNode } from "react";
import { DrawIcon } from "./ui";

/** A ring at a point. */
const o = (x: number, y: number, r = 1.8) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const PATHS: Record<string, string> = {
  extended: `M2 22L22 2${o(8.5, 15.5)}${o(15.5, 8.5)}`,
  info: `M4 20L13 11${o(4, 20)}M14 3h7v8h-7zM16 6h3M16 8.3h3`,
  angle: `M4 19L18 5M4 19h16M13 19a9 9 0 0 0-2.6-6.4${o(4, 19)}`,
  hray: `M6.8 12H22${o(5, 12)}`,
  crossline: `M12 2v20M2 12h20${o(12, 12, 2.4)}`,
  regression: `M3 17L21 5M3 21L21 9M3 13L21 1M6 18.5v-3M12 12v-3M18 9V6`,
  flat: `M3 5h18M3 19L21 11${o(3, 5)}${o(21, 11)}`,
  disjoint: `M3 4L21 9M3 20L21 15${o(3, 4)}${o(21, 15)}`,
  pitchfork: `M3 12h18M9 5h12M9 19h12M9 5v14${o(3, 12)}`,
  fibext: `M3 20L9 9l4 5M13 4h8M13 9h8M13 14h8${o(3, 20)}${o(9, 9)}`,
  fibchannel: `M2 14L14 3M5 17L17 6M10 22L22 11${o(2.5, 13.5)}`,
  fibtime: `M4 3v18M8 3v18M14 3v18M21 3v18`,
  fibfan: `M3 21L21 3M3 21L21 10M3 21L21 16M3 21L12 3${o(3, 21)}`,
  fibcircles: `${o(12, 12, 3)}${o(12, 12, 6)}${o(12, 12, 9.5)}`,
  gannbox: `M4 4h16v16H4zM4 10h16M4 14h16M10 4v16M14 4v16`,
  gannfan: `M3 21L21 3M3 21L21 12M3 21L12 3M3 21L21 17M3 21L7 3`,
  rotrect: `M12 2.5L21.5 12 12 21.5 2.5 12z`,
  triangle: `M12 4L21 19H3z`,
  polyline: `M4 19L8 6l8 5 4-7M4 19l16-2V4${o(8, 6)}${o(16, 11)}`,
  path: `M3 19L9 8l5 6 6-9M15 4.5l5.2.3.6 5.2`,
  curve: `M4 20C5 8 12 4 20 4${o(4, 20)}${o(20, 4)}`,
  prange: `M4 3h16M4 21h16M12 6v12M9 8.5L12 5.5l3 3M9 15.5l3 3 3-3`,
  drange: `M3 4v16M21 4v16M6 12h12M8.5 9L5.5 12l3 3M15.500 9l3 3-3 3`,
  project: `M3 20L9 9l4 5M13 14l7-9M15.500 5.300l4.700-.500.3 4.700`,
  long: `M4 3h16v10H4zM4 13h16v7H4zM12 10.500V6M9.800 8L12 5.800 14.200 8`,
  short: `M4 4h16v7H4zM4 11h16v10H4zM12 13.500V18M9.800 16l2.200 2.200 2.200-2.200`,
  pinned: `M6 6V4h9v2M10.500 4v10M8.500 14h4M18 10v10M15 13l3-3 3 3M15 20h6`,
  note: `M4 4h16v12l-4 4H4zM16 20v-4h4M8 9h8M8 13h5`,
  pnote: `M4 20L11 12M10 4h11v8H10zM13 8h5${o(4, 20)}`,
  callout: `M3 4h18v12H11l-5 5v-5H3zM7 8h10M7 12h6`,
  ptag: `M3 12L8 6h13v12H8zM12 12h5`,
  flag: `M5 21V4M5 4h13l-3 4 3 4H5`,
  up: `M12 3l7 8h-4v9H9v-9H5z`,
  down: `M12 21l7-8h-4V4H9v9H5z`,
  vwap: `M3 20C7 8 10 16 13 11s5-3 8-7${o(3, 20)}M3 5v6M6 4v4`,
  impulse: `M2 20L7 10l3 5 6-11 2 6 4-7`,
  abc: `M3 5l5 12 5-7 7 11${o(3, 5)}${o(8, 17)}${o(13, 10)}`,
  eraser: `M8 20h12M4.500 14.500L14 5l6 6-9 9H8zM9 10l6 6`,
  dot: `${o(12, 12, 1)}${o(12, 12, 2.4)}`,
  pointer: `M5 3l14 8-6 1.500L9.500 19z`,
};
const GIVEN: Record<string, ReactNode> = { rect: <Square />, brush: <Brush />, marker: <Highlighter />, text: <Type />, measure: <Ruler /> };

export function ToolIcon({ name }: { name: string }) {
  if (GIVEN[name]) return GIVEN[name];
  if (!PATHS[name]) return <DrawIcon name={name} />;
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
