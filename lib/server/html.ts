// Small server-rendered pages (sign-in, account, admin). Every value is escaped unless it was built by html`` itself.
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { BRAND, BRAND_PARTS, ICONS, LOGO } from "../brand.ts";

export class Raw {
  text: string;
  constructor(text: string) {
    this.text = text;
  }
}
type Value = string | number | null | undefined | false | Raw | Raw[];
const esc = (v: unknown) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const show = (v: Value): string =>
  v === null || v === undefined || v === false ? "" : Array.isArray(v) ? v.map(show).join("") : v instanceof Raw ? v.text : esc(v);
export const html = (parts: TemplateStringsArray, ...values: Value[]) => new Raw(parts.reduce((out, p, i) => out + show(values[i - 1]) + p));

/** A text in both languages. The page shows the one the visitor chose and hides the other. */
export const say = (km: string | Raw, en: string | Raw) => html`<span class="km" lang="km">${km}</span><span class="en" lang="en">${en}</span>`;

// The same colours as app/globals.css. The fonts are this site's own files (public/fonts).
const DARK = "--dlow:#f8fafc;--financial:#2dd4bf;";
const LIGHT = "--dlow:#0f172a;--financial:#00877f;--shell:#f3f5f8;--panel:#fff;--soft:#f6f8fa;--tint:#eaf1fe;--text:#111827;--muted:#5b687d;--line:#e2e7ee;--focus:#1d55d0;--accent:#2563eb;--on:#fff;--up:#047857;--down:#c22740;--rise:#e6f5ee;--fall:#fdecef;color-scheme:light";
const THEMES: Record<string, string> = {
  light: LIGHT,
  midnight: DARK + "--shell:#0b1220;--panel:#121b2c;--soft:#172236;--tint:#1a3059;--text:#eef3fb;--muted:#9dacc4;--line:#25324a;--focus:#8ab4ff;--accent:#2f6df0;--on:#fff;--up:#3fd0a0;--down:#ff8799;--rise:#11342f;--fall:#3d2130;color-scheme:dark",
  emerald: DARK + "--shell:#0a1112;--panel:#111a1b;--soft:#172324;--tint:#123a32;--text:#ecf7f4;--muted:#98b0ad;--line:#243536;--focus:#4fe0b8;--accent:#2bd4a6;--on:#06211a;--up:#3bd6a8;--down:#ff8799;--rise:#12362c;--fall:#3a2228;color-scheme:dark",
};
/** What every page of this kind starts with; the look of the ordinary ones follows in CSS, of the sign-in and register pages in authPages.ts. */
const BASE = `@font-face{font-family:"Inter Variable";src:url(/fonts/inter-latin.woff2) format("woff2");font-weight:100 900;font-display:swap;unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2122,U+2190-2193}
@font-face{font-family:"Noto Sans Khmer Variable";src:url(/fonts/noto-sans-khmer.woff2) format("woff2");font-weight:100 900;font-display:swap;unicode-range:U+1780-17FF,U+19E0-19FF,U+200C-200D,U+25CC}
@font-face{font-family:"Outfit";src:url(/fonts/outfit-latin-700.woff2) format("woff2");font-weight:700;font-display:swap}
*{box-sizing:border-box}body.km .en,body.en .km{display:none}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}`;
const CSS = `body{font:15px/1.6 "Inter Variable","Noto Sans Khmer Variable",system-ui,sans-serif;background:var(--shell);color:var(--text);min-height:100dvh;margin:0;display:flex;flex-direction:column}
.top{background:var(--panel);border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:16px;height:64px;flex:none;padding:0 24px}
.name{display:flex;align-items:center;gap:10px;color:var(--dlow);font:700 22px/1.2 "Outfit","Inter Variable",sans-serif;letter-spacing:-.5px;white-space:nowrap}.name img{flex:none;width:36px;height:36px}.name span span{color:var(--financial)}
main{width:100%;max-width:440px;margin:auto;padding:24px 16px 48px;display:grid;gap:16px;min-width:0}main.mid{max-width:760px;margin-block:0 auto}main.wide{max-width:1200px;margin-block:0 auto}main>*{min-width:0}
.card{background:var(--panel);border:1px solid var(--line);border-radius:16px;box-shadow:0 1px 2px #1118270a;padding:24px}
h1{font-size:22px;line-height:1.5;margin:0}h2{font-size:16px;margin:0 0 4px}p{margin:4px 0 0}p,small{color:var(--muted)}small{font-size:13px}
label{display:block;margin-top:16px;font-size:14px;font-weight:500}form>label:first-of-type{margin-top:20px}
input,select{width:100%;min-height:46px;margin-top:6px;padding:9px 12px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:inherit;font:inherit;font-size:16px;outline:none}
input:focus,select:focus{border-color:var(--focus);box-shadow:0 0 0 3px color-mix(in srgb,var(--focus) 18%,transparent)}
button,a.b{display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin-top:20px;padding:8px 18px;border-radius:10px;border:1px solid var(--accent);background:var(--accent);color:var(--on);font:inherit;font-weight:600;cursor:pointer}
:is(button,a,input,select){transition:background-color .18s,border-color .18s,color .18s,box-shadow .18s,filter .18s,scale .1s}@media(hover:hover){button:hover,a.b:hover{filter:brightness(.94)}}button:active,a.b:active{scale:.98}input:user-invalid{border-color:var(--down)}
button.o,button.d{background:var(--panel);color:var(--text);border-color:var(--line);font-weight:500}button.d{color:var(--down)}button.full{width:100%}
.top button{margin:0;min-height:40px;padding:0 12px;border:0;font-size:14px}.top form{margin:0}
a{color:var(--focus);text-decoration:none}a:hover{text-decoration:underline}nav{display:flex;flex-wrap:wrap;gap:0 20px;font-size:14px;font-weight:500}nav a{display:inline-flex;align-items:center;min-height:44px}
.msg{border-radius:10px;padding:10px 14px;margin-top:16px;font-size:14px}p.err{background:var(--fall)}p.ok{background:var(--rise)}.err{color:var(--down)}.ok{color:var(--up)}
.badge{display:inline-block;background:var(--tint);color:var(--focus);border-radius:99px;padding:2px 10px;font-size:13px;font-weight:500}.badge.ok{background:var(--rise);color:var(--up)}.badge.err{background:var(--fall);color:var(--down)}
.scroll{overflow-x:auto;margin:12px -24px -24px}table{border-collapse:collapse;width:100%;font-size:14px;font-variant-numeric:tabular-nums}td,th{border-top:1px solid var(--line);padding:11px 12px;text-align:left;white-space:nowrap}:is(td,th):first-child{padding-left:24px}:is(td,th):last-child{padding-right:24px}th{color:var(--muted);font-size:13px;font-weight:500}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:12px}.tiles div{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:14px 18px}.tiles small,.tiles b{display:block}.tiles b{font-size:22px;font-variant-numeric:tabular-nums}
.who{display:flex;align-items:center;gap:16px}.who i{background:var(--tint);color:var(--focus);border-radius:50%;flex:none;display:grid;place-items:center;width:52px;height:52px;font-size:20px;font-style:normal;font-weight:600}.who div{min-width:0}.who :is(h1,p){overflow-wrap:anywhere}
.scroll+p{margin-top:38px}.tabs{border-bottom:1px solid var(--line);gap:0 22px}.tabs a{color:var(--muted)}.tabs a{position:relative}.tabs a[aria-current]{color:var(--text)}.tabs a[aria-current]:after{content:"";position:absolute;inset:auto 0 0;height:2px;background:var(--accent)}code{background:var(--soft);border:1px solid var(--line);border-radius:6px;padding:2px 6px;font-size:13px;overflow-wrap:anywhere}
.two{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}.links{display:flex;flex-wrap:wrap;gap:12px}
form.row{display:inline}form.row button{min-height:36px;margin:0;padding:4px 12px}.out button{margin-top:16px}:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.msg{animation:in .18s ease-out}@keyframes in{from{opacity:0;translate:0 -4px}}
@media(max-width:640px){.top{height:56px;padding:0 8px 0 16px}.name img{width:32px;height:32px}main{margin-block:0 auto;padding:16px 16px 32px;gap:12px}.card{padding:20px 16px}.scroll{margin:12px -16px -20px}:is(td,th):first-child{padding-left:16px}.two{grid-template-columns:1fr;gap:12px}.tiles{grid-template-columns:1fr 1fr;gap:8px}form:not(.row,.top form) button{width:100%}}`;

export const brandLink = (size: number) =>
  html`<a class="name" href="/"><img src="${LOGO}" alt="" width="${size}" height="${size}"><span translate="no">${BRAND_PARTS[0]}<span>${BRAND_PARTS[1]}</span></span></a>`;

/** `bars`: the page paints up to the edges of a phone's screen, and the bar of the browser gets this colour, for each theme. */
type Options = { status?: number; refresh?: number; cookies?: string[]; script?: string; google?: boolean; bars?: Record<string, string> };
/** What the button "Continue with Google" needs, in the words of Google's own list (docs/GOOGLE_SIGN_IN.md): its script, its frame, its
 *  requests and its style sheet, each only below accounts.google.com/gsi, and the logo that its script has as data. */
const GSI = "https://accounts.google.com/gsi/";
/** The document around a page. Without `script` no script can run on it; with it, only exactly that one, and with `google` also Google's. */
export async function respond(title: string, inside: (lang: "km" | "en") => Raw, css: string, options: Options = {}) {
  const kept = await cookies(); // the choices made on the website itself
  const lang = kept.get("atc_lang")?.value === "en" ? "en" : "km";
  const chosen = kept.get("atc_theme")?.value || "";
  const theme = Object.hasOwn(THEMES, chosen) ? chosen : "light";
  const g = options.google && options.script;
  const headers = new Headers({
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    // Google compares the origin of the page with its list, so on those pages it is told the origin, never the address of the page.
    "Referrer-Policy": g ? "strict-origin-when-cross-origin" : "same-origin",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": `default-src 'none';${options.script ? ` script-src 'sha256-${createHash("sha256").update(options.script).digest("base64")}'${g ? ` ${GSI}client` : ""};` : ""}${g ? ` frame-src ${GSI}; connect-src ${GSI};` : ""} img-src 'self'${g ? " data:" : ""}; style-src 'unsafe-inline'${g ? ` ${GSI}style` : ""}; font-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,
  });
  if (g) headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups"); // the window of Google may answer this page, nobody else's may reach it
  for (const c of options.cookies || []) headers.append("Set-Cookie", c);
  const doc = html`<!DOCTYPE html><html lang="${lang}" data-theme="${theme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1${options.bars && ",viewport-fit=cover"}">${options.bars && html`<meta name="theme-color" media="(max-width:760px)" content="${options.bars[theme]}">`}
${options.refresh ? html`<meta http-equiv="refresh" content="${options.refresh}">` : null}<title>${title} · ${BRAND}</title><link rel="icon" type="image/png" sizes="32x32" href="${ICONS.small}"><link rel="icon" type="image/png" sizes="192x192" href="${ICONS.large}"><link rel="apple-touch-icon" href="${ICONS.apple}"><style>:root{${new Raw(THEMES[theme])}}${new Raw(BASE + css)}</style></head>
<body class="${lang}">${inside(lang)}${options.script && html`<script>${new Raw(options.script)}</script>`}</body></html>`;
  return new Response(doc.text, { status: options.status || 200, headers });
}

export const page = (title: string, body: Raw, options: Options & { size?: "mid" | "wide" } = {}) =>
  respond(
    title,
    (lang) => html`<header class="top">${brandLink(36)}<form method="post" action="/account/language"><button class="o" name="lang" value="${lang === "km" ? "en" : "km"}">${lang === "km" ? "English" : "ភាសាខ្មែរ"}</button></form></header>
<main class="${options.size || ""}">${body}</main>`,
    CSS,
    options,
  );
