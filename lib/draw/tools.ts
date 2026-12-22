// Every drawing tool there is. The toolbar, the settings, the store and the engine all read this one list, so a tool that is not complete
// is simply not in it.

/** What a drawing of this tool can have. The settings show only this. */
export type Can = {
  line?: true;
  fill?: true;
  extend?: true; // goes on to the edge of the chart
  text?: true;
  time?: true;
  price?: true;
  align?: true; // can be held to steps of 45 degrees while it is drawn or edited
  heads?: true; // arrow heads at its ends
  mid?: true; // a line in the middle
  stats?: true; // how far, how long, how steep
  levels?: true;
  zones?: true; // a colour for the target and one for the stop
};
export type Group = "lines" | "channels" | "fib" | "shapes" | "measure" | "notes" | "patterns";
/**
 * `n`: how many anchors it has. `free`: "drag" follows the pointer like a pen, "clicks" goes on until the person ends it.
 * `box`: a side is held to the other one when the angle is held (a square, a circle).
 */
export type Tool = { group: Group; km: string; en: string; n: number; free?: "drag" | "clicks"; box?: true; can: Can };

const LINE = { line: true, text: true, time: true, price: true, align: true } as const;
const AREA = { ...LINE, fill: true } as const;
const WORDS = { text: true, time: true, price: true } as const;

/** The tools whose measurement labels a click shows or hides. */
export const POSITIONS = ["long", "short"];

export const TOOLS = {
  trend: { group: "lines", km: "Trend Line", en: "Trend Line", n: 2, can: { ...LINE, extend: true, heads: true, stats: true } },
  ray: { group: "lines", km: "កាំរស្មី (Ray)", en: "Ray", n: 2, can: { ...LINE, stats: true } },
  extended: { group: "lines", km: "បន្ទាត់វែងទាំងសងខាង", en: "Extended Line", n: 2, can: { ...LINE, stats: true } },
  arrow: { group: "lines", km: "ព្រួញ", en: "Arrow", n: 2, can: { ...LINE, stats: true } },
  info: { group: "lines", km: "បន្ទាត់ព័ត៌មាន", en: "Info Line", n: 2, can: { ...LINE, extend: true, heads: true, stats: true } },
  angle: { group: "lines", km: "មុំបន្ទាត់", en: "Trend Angle", n: 2, can: { ...LINE, extend: true } },
  level: { group: "lines", km: "Horizontal Line", en: "Horizontal Line", n: 1, can: { line: true, text: true, price: true } },
  hray: { group: "lines", km: "Horizontal Ray", en: "Horizontal Ray", n: 1, can: { line: true, text: true, time: true, price: true } },
  vline: { group: "lines", km: "Vertical Line", en: "Vertical Line", n: 1, can: { line: true, text: true, time: true } },
  crossline: { group: "lines", km: "បន្ទាត់ខ្វែង", en: "Cross Line", n: 1, can: { line: true, time: true, price: true } },

  channel: { group: "channels", km: "ឆានែលស្រប", en: "Parallel Channel", n: 3, can: { ...AREA, extend: true, mid: true } },
  regression: { group: "channels", km: "ឆានែល Regression", en: "Regression Channel", n: 2, can: { line: true, fill: true, extend: true, time: true } },
  flat: { group: "channels", km: "ឆានែលរាបម្ខាង", en: "Flat Top/Bottom", n: 3, can: { ...AREA } },
  disjoint: { group: "channels", km: "ឆានែលមិនស្រប", en: "Disjoint Channel", n: 3, can: { ...AREA } },
  pitchfork: { group: "channels", km: "Pitchfork", en: "Pitchfork", n: 3, can: { line: true, fill: true, time: true, price: true } },

  fib: { group: "fib", km: "Fibonacci Retracement", en: "Fibonacci Retracement", n: 2, can: { line: true, extend: true, time: true, price: true, levels: true } },
  fibext: { group: "fib", km: "Fibonacci Extension តាមនិន្នាការ", en: "Trend-Based Fib Extension", n: 3, can: { line: true, extend: true, time: true, price: true, levels: true } },
  fibchannel: { group: "fib", km: "Fibonacci Channel", en: "Fibonacci Channel", n: 3, can: { line: true, extend: true, time: true, price: true, levels: true } },
  fibtime: { group: "fib", km: "Fibonacci Time Zone", en: "Fibonacci Time Zone", n: 2, can: { line: true, time: true, price: true, levels: true } },
  fibfan: { group: "fib", km: "Fibonacci Fan", en: "Fibonacci Fan", n: 2, can: { line: true, time: true, price: true, levels: true } },
  fibcircles: { group: "fib", km: "Fibonacci Circles", en: "Fibonacci Circles", n: 2, can: { line: true, time: true, price: true, levels: true } },
  gannbox: { group: "fib", km: "Gann Box", en: "Gann Box", n: 2, can: { line: true, time: true, price: true, levels: true } },
  gannfan: { group: "fib", km: "Gann Fan", en: "Gann Fan", n: 2, can: { line: true, time: true, price: true, align: true } },

  rect: { group: "shapes", km: "ចតុកោណ", en: "Rectangle", n: 2, box: true, can: { ...AREA, extend: true, mid: true } },
  rotrect: { group: "shapes", km: "ចតុកោណទ្រេត", en: "Rotated Rectangle", n: 3, can: { ...AREA } },
  ellipse: { group: "shapes", km: "អេលីប", en: "Ellipse", n: 2, box: true, can: { ...AREA } },
  circle: { group: "shapes", km: "រង្វង់", en: "Circle", n: 2, can: { ...AREA } },
  triangle: { group: "shapes", km: "ត្រីកោណ", en: "Triangle", n: 3, can: { ...AREA } },
  polyline: { group: "shapes", km: "បន្ទាត់ច្រើនជ្រុង", en: "Polyline", n: 100, free: "clicks", can: { line: true, fill: true, time: true, price: true, align: true } },
  path: { group: "shapes", km: "ផ្លូវមានព្រួញ", en: "Path", n: 100, free: "clicks", can: { line: true, time: true, price: true, align: true } },
  curve: { group: "shapes", km: "ខ្សែកោង", en: "Curve", n: 3, can: { line: true, time: true, price: true } },
  brush: { group: "shapes", km: "ជក់", en: "Brush", n: 1, free: "drag", can: { line: true } },
  marker: { group: "shapes", km: "ហ្វឺតពណ៌", en: "Highlighter", n: 1, free: "drag", can: { line: true } },

  measure: { group: "measure", km: "វាស់ចម្ងាយ", en: "Measure", n: 2, can: { line: true, fill: true, time: true, price: true } },
  prange: { group: "measure", km: "ចន្លោះតម្លៃ", en: "Price Range", n: 2, can: { line: true, fill: true, time: true, price: true } },
  drange: { group: "measure", km: "ចន្លោះពេល និងចំនួនទៀន", en: "Date and Bars Range", n: 2, can: { line: true, fill: true, time: true, price: true } },
  project: { group: "measure", km: "ប៉ាន់គោលដៅតម្លៃ", en: "Price Projection", n: 3, can: { line: true, time: true, price: true } },
  long: { group: "measure", km: "វិភាគទិញ (Long)", en: "Long Position", n: 3, can: { line: true, fill: true, time: true, price: true, zones: true } },
  short: { group: "measure", km: "វិភាគលក់ (Short)", en: "Short Position", n: 3, can: { line: true, fill: true, time: true, price: true, zones: true } },

  text: { group: "notes", km: "អក្សរ", en: "Text", n: 1, can: WORDS },
  pinned: { group: "notes", km: "អក្សរជាប់អេក្រង់", en: "Anchored Text", n: 1, can: { text: true } },
  note: { group: "notes", km: "កំណត់ចំណាំ", en: "Note", n: 1, can: WORDS },
  pnote: { group: "notes", km: "កំណត់ចំណាំតម្លៃ", en: "Price Note", n: 2, can: { line: true, text: true, time: true, price: true } },
  callout: { group: "notes", km: "ប្រអប់ចង្អុល", en: "Callout", n: 2, can: { line: true, text: true, time: true, price: true } },
  ptag: { group: "notes", km: "ស្លាកតម្លៃ", en: "Price Label", n: 1, can: { time: true, price: true } },
  flag: { group: "notes", km: "ទង់", en: "Flag Marker", n: 1, can: WORDS },
  up: { group: "notes", km: "ព្រួញឡើង", en: "Arrow Up", n: 1, can: WORDS },
  down: { group: "notes", km: "ព្រួញចុះ", en: "Arrow Down", n: 1, can: WORDS },

  vwap: { group: "patterns", km: "VWAP ចាប់ពីទៀនមួយ", en: "Anchored VWAP", n: 1, can: { line: true, time: true } },
  impulse: { group: "patterns", km: "Elliott 1-2-3-4-5", en: "Elliott Impulse (12345)", n: 6, can: { line: true, time: true, price: true } },
  abc: { group: "patterns", km: "Elliott A-B-C", en: "Elliott Correction (ABC)", n: 4, can: { line: true, time: true, price: true } },
} satisfies Record<string, Tool>;
export type ToolId = keyof typeof TOOLS;
export const toolOf = (type: string): Tool | undefined => (Object.hasOwn(TOOLS, type) ? (TOOLS as Record<string, Tool>)[type] : undefined);
export const TYPES = Object.keys(TOOLS) as ToolId[];
export const GROUPS: [Group, string, string][] = [
  ["lines", "បន្ទាត់", "Lines"],
  ["channels", "ឆានែល", "Channels"],
  ["fib", "Fibonacci និង Gann", "Fibonacci and Gann"],
  ["shapes", "រាង", "Shapes"],
  ["measure", "វាស់ និងវិភាគ", "Measure"],
  ["notes", "អក្សរ និងសញ្ញា", "Text and marks"],
  ["patterns", "លំនាំ", "Patterns"],
];
/** Tools whose first line can be turned while its width stays: the third anchor is the start of the second line. */
export const WIDE = ["channel", "fibchannel"];
/** Tools that are a pen. Their first and last point can be taken, not the hundreds between. */
export const PENS = ["brush", "marker"];
/** Tools that need words: without them there is nothing to see. */
export const SPOKEN = ["text", "pinned", "note", "callout"];
/** How many anchors a saved drawing needs at least. */
export const least = (type: string) => (toolOf(type)?.free ? 2 : (toolOf(type)?.n ?? 2));
