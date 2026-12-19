// Chart colours for the three V4 themes. UI colours live in app/globals.css.
export type ChartTheme = {
  name: string;
  dark: boolean;
  canvas: string;
  axis: string;
  grid: string;
  accent: string;
  up: string;
  down: string;
  text: string;
  ema: string;
  sma: string;
  cross: string;
};

export const THEMES: Record<"light" | "midnight" | "emerald", ChartTheme> = {
  light: {
    name: "Light Blue",
    dark: false,
    canvas: "#ffffff",
    axis: "#52647d",
    grid: "#eaf0f6",
    accent: "#2166ee",
    up: "#00a485",
    down: "#f14f65",
    text: "#101f37",
    ema: "#c27917",
    sma: "#7652dc",
    cross: "#8094b0",
  },
  midnight: {
    name: "Midnight Blue",
    dark: true,
    canvas: "#111c30",
    axis: "#a2b2ca",
    grid: "#202f46",
    accent: "#71a9ff",
    up: "#28c4ab",
    down: "#fb6c80",
    text: "#edf5ff",
    ema: "#ffc45d",
    sma: "#b7a1ff",
    cross: "#889bbd",
  },
  emerald: {
    name: "Emerald",
    dark: true,
    canvas: "#0f191a",
    axis: "#9eb7b5",
    grid: "#203031",
    accent: "#31dbab",
    up: "#28c89b",
    down: "#ff697d",
    text: "#f0f9f5",
    ema: "#fac363",
    sma: "#89afff",
    cross: "#92aaa9",
  },
};
export type ThemeId = keyof typeof THEMES;
export function themeId(v: unknown): ThemeId {
  return typeof v === "string" && Object.hasOwn(THEMES, v) ? (v as ThemeId) : "light";
}
