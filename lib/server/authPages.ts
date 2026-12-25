// The sign-in and the register page after the owner's reference picture (docs/AUTH_REDESIGN_REPORT.md).
// Both work as plain forms without any script. The script below adds the eye buttons, the messages under a field while typing, the
// language without a new page, and the busy button. Its hash is the only script the browser may run here (Content-Security-Policy).
// With Google sign-in turned on, it also loads Google's own script, which draws the official button; only then may that one run too.
// A password is never put back into a page, never kept by the script, and hidden again before the form leaves.
import { EMAIL, PASSWORD_MAX, PASSWORD_MIN } from "./accounts.ts";
import { cookieFrom, pilotAuthEnabled, privateCookie } from "./auth.ts";
import { googleClient, NONCE_COOKIE, NONCE_MINUTES, nonceFor } from "./google.ts";
import { brandLink, html, Raw, respond, say } from "./html.ts";

type Text = readonly [km: string, en: string];
/** What went wrong, in the words the person sees. The other account pages use the same list. */
export const PROBLEM: Record<string, Text> = {
  disabled: ["ការចុះឈ្មោះមិនទាន់បើកទេ", "Accounts are not turned on here."],
  "bad-email": ["អ៊ីមែលមិនត្រឹមត្រូវ", "That email address is not valid."],
  "bad-name": ["សូមបញ្ចូលឈ្មោះ", "Please enter a name."],
  "bad-password": ["លេខសម្ងាត់ត្រូវមាន 10 ទៅ 128 តួ", "The password must have 10 to 128 characters."],
  "weak-password": ["លេខសម្ងាត់ងាយទាយពេក", "That password is too easy to guess."],
  "password-mismatch": ["លេខសម្ងាត់មិនដូចគ្នាទេ", "Passwords do not match"],
  "email-in-use": ["អ៊ីមែលនេះមានគណនីរួចហើយ។ សូមចូលគណនី", "This email already has an account. Please sign in."],
  "bad-login": ["អ៊ីមែល ឬលេខសម្ងាត់មិនត្រឹមត្រូវ", "The email or password is not correct."],
  "wrong-password": ["លេខសម្ងាត់មិនត្រឹមត្រូវ", "The password is not correct."],
  "too-many": ["ព្យាយាមច្រើនដងពេក។ សូមរង់ចាំ 15 នាទី", "Too many attempts. Please wait 15 minutes."],
  "bad-link": ["តំណនេះផុតកំណត់ ឬបានប្រើរួច", "This link has expired or was already used."],
  "google-failed": ["ការចូលដោយ Google មិនបានសម្រេច។ សូមព្យាយាមម្ដងទៀត", "Google sign-in did not work. Please try again."],
  "google-away": ["ឥឡូវនេះមិនអាចចូលដោយ Google បានទេ។ សូមប្រើអ៊ីមែល និងលេខសម្ងាត់", "Google sign-in is not available right now. Please use your email and password."],
  "google-unverified": ["Google មិនទាន់បានបញ្ជាក់អ៊ីមែលនេះទេ។ សូមបញ្ជាក់វានៅ Google ជាមុនសិន ឬចុះឈ្មោះដោយលេខសម្ងាត់", "Google has not confirmed this email address yet. Confirm it with Google first, or register with a password."],
  "google-disabled": ["គណនីនេះមិនអាចចូលបានទេ។ សូមទាក់ទងម្ចាស់គេហទំព័រ", "This account cannot sign in. Please contact the owner of the website."],
  "google-password-only": ["គណនីនេះចូលបានតែដោយអ៊ីមែល និងលេខសម្ងាត់ប៉ុណ្ណោះ", "This account can only sign in with its email and password."],
  "google-other": ["គណនីដែលមានអ៊ីមែលនេះ បានភ្ជាប់ជាមួយគណនី Google ផ្សេងរួចហើយ។ សូមចូលដោយលេខសម្ងាត់", "The account with this email is connected to another Google account. Please sign in with your password."],
  "google-late": ["ហួសពេលកំណត់ហើយ។ សូមចុចប៊ូតុង Google ម្ដងទៀត", "That took too long. Please press the Google button again."],
  "no-mail": ["គេហទំព័រនេះមិនទាន់អាចផ្ញើអ៊ីមែលទេ។ សូមទាក់ទងម្ចាស់ដើម្បីទទួលតំណប្ដូរលេខសម្ងាត់", "This site cannot send email yet. Ask the owner for a reset link."],
};
export const problem = (code: string): Text => PROBLEM[code] || ["មានបញ្ហា។ សូមព្យាយាមម្ដងទៀត", "Something went wrong. Please try again."];
export const link = (view: string, back: string) => "/account/" + view + (back === "/" ? "" : "?return_to=" + encodeURIComponent(back));

const icon = (name: string, shape: string) => html`<svg class="${name}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${new Raw(shape)}</svg>`;
const EYE = icon("shut", '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>');
const EYE_OFF = icon("open", '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>');
const GLOBE = icon("globe", '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>');
const DOWN = icon("down", '<path d="m6 9 6 6 6-6"/>');
const LEFT = icon("left", '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>');
const CHECK = icon("tick", '<path d="M20 6 9 17l-5-5"/>');

const BACK: Text = ["ត្រឡប់ទៅគេហទំព័រ", "Back to the website"];

type Field = { name: string; label: Text; hint: Text; rest: string; empty: Text; says?: string[]; help?: Text; value?: string };
/** One field with its message below it. `code` is what the server found wrong with it, or null. */
function field(f: Field, lang: string, code: string | null, focus: boolean) {
  const secret = f.rest.includes('type="password"');
  const about = [f.help && f.name + "-help", f.name + "-why"].filter(Boolean).join(" ");
  const messages: [string, Text][] = [["empty", f.empty], ...(f.says || []).map((c): [string, Text] => [c, problem(c)])];
  return html`<div class="field"><label for="${f.name}">${say(...f.label)}</label>
<div class="${secret ? "box secret" : "box"}"><input id="${f.name}" name="${f.name}" ${new Raw(f.rest)} required placeholder="${lang === "km" ? f.hint[0] : f.hint[1]}" data-km="${f.hint[0]}" data-en="${f.hint[1]}" aria-describedby="${about}"${f.value ? html` value="${f.value}"` : null}${code && html` aria-invalid="true"`}${focus && html` autofocus`}>${
    secret && html`<button class="eye" type="button" aria-pressed="false" aria-controls="${f.name}" hidden>${EYE}${EYE_OFF}<span class="sr">${say("បង្ហាញលេខសម្ងាត់", "Show password")}</span></button>`
  }</div>
${f.help && html`<small id="${f.name}-help">${say(...f.help)}</small>`}<p class="why" id="${f.name}-why" aria-live="polite">${messages.map(([c, text]) => html`<span data-for="${c}"${c !== code && html` hidden`}>${say(...text)}</span>`)}</p></div>`;
}
const submit = (km: string, en: string, busyKm: string, busyEn: string) =>
  html`<button class="go" type="submit"><span class="idle">${say(km, en)}</span><span class="busy"><i></i>${say(busyKm, busyEn)}</span></button>`;

const NAME: Field = { name: "name", label: ["ឈ្មោះ", "Name"], hint: ["បញ្ចូលឈ្មោះរបស់អ្នក", "Enter your name"], rest: 'type="text" autocomplete="name" maxlength="60"', empty: PROBLEM["bad-name"] };
const MAIL: Field = {
  name: "email",
  label: ["អ៊ីមែល", "Email"],
  hint: ["បញ្ចូលអ៊ីមែលរបស់អ្នក", "Enter your email"],
  rest: 'type="email" autocomplete="username" autocapitalize="none" spellcheck="false"',
  empty: ["សូមបញ្ចូលអ៊ីមែល", "Please enter your email."],
  says: ["bad-email", "email-in-use"],
};
// The spelling check of some browsers sends what is typed to their maker, also from a password that is being shown.
const SECRET = 'type="password" autocapitalize="none" spellcheck="false" ';
const OLD: Field = { name: "password", label: ["លេខសម្ងាត់", "Password"], hint: ["បញ្ចូលលេខសម្ងាត់", "Enter your password"], rest: SECRET + 'autocomplete="current-password"', empty: ["សូមបញ្ចូលលេខសម្ងាត់", "Please enter your password."] };
const NEW: Field = {
  name: "password",
  label: ["លេខសម្ងាត់", "Password"],
  hint: ["បង្កើតលេខសម្ងាត់", "Create a password"],
  rest: SECRET + `autocomplete="new-password" minlength="${PASSWORD_MIN}"`,
  empty: ["សូមបង្កើតលេខសម្ងាត់", "Please create a password."],
  says: ["bad-password", "weak-password"],
  help: ["យ៉ាងតិច 10 តួ", "At least 10 characters"],
};
const AGAIN: Field = {
  name: "confirm",
  label: ["បញ្ជាក់លេខសម្ងាត់", "Confirm password"],
  hint: ["បញ្ចូលលេខសម្ងាត់ម្ដងទៀត", "Re-enter your password"],
  rest: SECRET + 'autocomplete="new-password"',
  empty: ["សូមបញ្ចូលលេខសម្ងាត់ម្ដងទៀត", "Please enter the password again."],
  says: ["password-mismatch"],
};

/** The place of Google's button. The script shows it and lets Google draw into it; without scripts there is no button that does nothing.
 *  The client ID and the nonce are meant to be seen: the value behind the nonce is in a cookie that no script can read. */
const googlePart = (client: string, nonce: string, back: string) => html`<div class="google" data-client="${client}" data-nonce="${nonce}" hidden>
<p class="or">${say("ឬ", "or")}</p><div class="gbox"></div><p class="busy"><i></i>${say("កំពុងចូល…", "Signing in…")}</p>
<p class="msg" role="alert" hidden>${say(...PROBLEM["google-away"])}</p>
<form method="post" action="/account/google" autocomplete="off"><input type="hidden" name="return_to" value="${back}"><input type="hidden" name="credential"></form></div>`;

export type Problem = { code: string; status: number; email?: string; name?: string };
/** `link`: an account has the address that Google confirmed. Its password is asked for once, before the two are connected. */
type Kind = "login" | "register" | "link";
function screen(kind: Kind, req: Request, back: string, wrong: Problem | null, { fresh = false, owner = "", cookies = [] as string[] } = {}) {
  const login = kind === "login", asks = kind === "link";
  const client = asks ? "" : googleClient();
  const nonce = client ? nonceFor(fresh ? undefined : cookieFrom(req, NONCE_COOKIE)) : null;
  const fields = login ? [MAIL, OLD] : asks ? [{ ...OLD, says: ["wrong-password"] }] : [NAME, MAIL, NEW, AGAIN];
  const kept: Record<string, string | undefined> = { email: wrong?.email?.slice(0, 200), name: wrong?.name?.slice(0, 60) };
  const at = wrong && (wrong.code === "bad-name" ? NAME : fields.find((f) => f.says?.includes(wrong.code))); // the field the message belongs to
  const shown = (f: Field) => (wrong && f === at ? (f === NAME ? "empty" : wrong.code) : null);
  const first = at || (wrong?.code === "bad-login" ? OLD : null);
  // The way back is written twice: `home` is the arrow before the logo on phones, `back` the words beside the language on wider screens.
  // Only one of them is ever displayed, so each layout has it in the right place for the keyboard and a screen reader too.
  const inside = (lang: string) => html`<main${kind === "register" && html` class="new${nonce && " more"}"`}>
<a class="home" href="${back}">${LEFT}<span class="sr">${say(...BACK)}</span></a>
<aside>${brandLink(44)}<div class="pitch"><p class="lead">${say(html`ដំណើរជួញដូររបស់អ្នក<br>ចាប់ផ្ដើមនៅទីនេះ។`, "Your trading journey starts here.")}</p>
<p>${say("មើលក្រាហ្វតម្លៃផ្ទាល់ វិភាគចលនាតម្លៃ និងតាមដាន P&L របស់អ្នកនៅកន្លែងតែមួយ។", "Access real-time charts, analyse price movements, and track your P&L in one place.")}</p></div>
<img class="art" src="/art/auth-chart.svg" alt="" width="1488" height="1452"></aside>
<div class="side"><div class="tools">
<details class="lang"><summary><span class="sr">${say("ភាសា៖ ", "Language: ")}</span>${GLOBE}${say("ភាសាខ្មែរ", "English")}${DOWN}</summary>
<form method="post" action="/account/language">${(["en", "km"] as const).map((l) => html`<button name="lang" value="${l}" lang="${l}"${l === lang && html` aria-current="true"`}>${l === "en" ? "English" : "ភាសាខ្មែរ"}${CHECK}</button>`)}</form></details>
<a class="back" href="${back}">${say(...BACK)}</a></div>
<div class="room"><h1>${login ? say("សូមស្វាគមន៍ការត្រឡប់មកវិញ", "Welcome back") : asks ? say("ភ្ជាប់គណនី Google", "Connect your Google account") : say("បង្កើតគណនី", "Create an account")}</h1>
${asks && html`<p class="note ask">${say(html`<b>${owner}</b> មានគណនីនៅទីនេះរួចហើយ។ សូមបញ្ចូលលេខសម្ងាត់របស់គណនីនោះម្ដង ដើម្បីបញ្ជាក់ថាជារបស់អ្នក។`, html`<b>${owner}</b> already has an account here. Enter its password once, to show that it is yours.`)}</p>`}
<p class="note">${say("ប្រើលេខសម្ងាត់គេហទំព័រ មិនមែនលេខសម្ងាត់ MT5 ទេ។", "Use your website password, not your MT5 password.")}</p>
${wrong && !at && html`<p class="msg" role="alert">${say(...problem(wrong.code))}</p>`}
<form class="sign" method="post" action="/account/${asks ? "google/connect" : kind}"><input type="hidden" name="return_to" value="${back}">
${asks && html`<input class="sr" type="email" autocomplete="username" value="${owner}" readonly tabindex="-1" aria-hidden="true">`}
${fields.map((f) => field({ ...f, value: kept[f.name] }, lang, shown(f), f === first))}
${(login || asks) && html`<p class="forgot"><a href="/account/forgot">${say("ភ្លេចលេខសម្ងាត់?", "Forgot password?")}</a></p>`}
${login ? submit("ចូលគណនី", "Sign in", "កំពុងចូល…", "Signing in…") : asks ? submit("ភ្ជាប់ និងចូលគណនី", "Connect and sign in", "កំពុងភ្ជាប់…", "Connecting…") : submit("បង្កើតគណនី", "Create account", "កំពុងបង្កើតគណនី…", "Creating account…")}</form>
${nonce && googlePart(client, nonce.shown, back)}
${
  asks
    ? html`<p class="other"><a href="${link("login", back)}">${say("ត្រឡប់ទៅទំព័រចូលគណនី", "Back to sign in")}</a></p>`
    : login
    ? html`<p class="other">${say("មិនទាន់មានគណនី?", "New here?")} <a href="${link("register", back)}">${say("បង្កើតគណនី", "Create an account")}</a></p>
${pilotAuthEnabled() && html`<p class="other"><a href="/signin-with-chatgpt?code=1&amp;return_to=${encodeURIComponent(back)}">${say("ចូលដោយ Access code ចាស់", "Use an earlier access code")}</a></p>`}`
    : html`<p class="other">${say("មានគណនីរួចហើយ?", "Already have an account?")} <a href="${link("login", back)}">${say("ចូលគណនី", "Sign in")}</a></p>`
}</div></div></main>`;
  if (nonce) cookies = [...cookies, privateCookie(req, NONCE_COOKIE, nonce.own, NONCE_MINUTES * 60, "/account")];
  return respond(login ? "Sign in" : asks ? "Connect Google" : "Create an account", inside, CSS, { status: wrong?.status, script: script(!!nonce), google: !!nonce, cookies, bars: BARS });
}
export const loginPage = (req: Request, back: string, wrong: Problem | null = null, more: { fresh?: boolean; cookies?: string[] } = {}) => screen("login", req, back, wrong, more);
export const registerPage = (req: Request, back: string, wrong: Problem | null = null) => screen("register", req, back, wrong);
export const linkPage = (req: Request, back: string, owner: string, wrong: Problem | null = null) => screen("link", req, back, wrong, { owner });

/** The page behind the card on a phone, for each theme of the website. */
const BARS = { light: "#e9f2fa", midnight: "#061827", emerald: "#0a1112" };
// Desktop and tablet: two parts beside each other. Up to 760 px ("Style 03" of the owner): one column, an arrow back, the brand and the language above a
// card of frosted glass, candles and a teal light behind it. The themes have the same sizes there; only colours and shadows differ.
const CSS = `:root{--edge:color-mix(in srgb,var(--muted) 32%,var(--line));--back:var(--shell)}
body{font:15px/1.5 "Inter Variable","Noto Sans Khmer Variable",system-ui,sans-serif;background:var(--back);color:var(--text);min-height:100dvh;margin:0;display:grid;padding:24px}
p,h1{margin:0}[hidden]{display:none!important}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}svg{flex:none}
a{color:var(--focus);text-decoration:none}@media(hover:hover){a:hover{text-decoration:underline}.name:hover{text-decoration:none}}
:is(a,button,input,summary){transition:background-color .18s,border-color .18s,color .18s,box-shadow .18s,scale .1s}:is(a,button,summary):focus-visible{outline:2px solid var(--focus);outline-offset:2px}a:focus-visible{border-radius:6px}
main{width:100%;max-width:980px;min-width:0;margin:auto;background:var(--panel)}
.name{display:inline-flex;align-items:center;gap:12px;color:var(--dlow);font:700 22px/1.2 "Outfit","Inter Variable",sans-serif;letter-spacing:-.5px;white-space:nowrap}.name img{flex:none;width:44px;height:44px}.name span span{color:var(--financial)}
.tools{display:flex;align-items:center;justify-content:flex-end;font-size:14px;font-weight:500}.back{display:inline-flex;align-items:center;min-height:40px}.home{display:none}
.lang{position:relative}summary{display:flex;align-items:center;gap:7px;min-height:40px;padding:0 8px;border-radius:8px;cursor:pointer;list-style:none;user-select:none}summary::-webkit-details-marker{display:none}.down{width:16px;height:16px;transition:rotate .18s}[open] .down{rotate:180deg}
.lang form{position:absolute;z-index:2;top:calc(100% + 4px);right:0;min-width:164px;padding:6px;background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:0 12px 32px #11182724,0 2px 6px #1118270f;animation:in .18s ease-out}
.lang button{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:40px;padding:0 10px;border:0;border-radius:8px;background:none;color:inherit;font:inherit;cursor:pointer}.lang button:not([aria-current]) .tick{display:none}.tick{width:16px;height:16px;color:var(--focus)}@media(hover:hover){.lang button:hover,summary:hover{background:var(--soft)}}
.room{width:100%;max-width:400px;margin:auto}h1{font-size:28px;line-height:1.25;font-weight:700;letter-spacing:-.02em}.note{margin-top:6px;color:var(--muted);font-size:14px}
.msg{margin-top:16px;padding:10px 14px;border-radius:10px;background:var(--fall);color:var(--down);font-size:14px;animation:in .18s ease-out}
.sign{margin-top:22px}.field{margin-top:14px}label{display:block;margin-bottom:5px;font-size:14px;font-weight:600;line-height:1.45}
.box{position:relative}input{display:block;width:100%;height:46px;padding:0 14px;border:1px solid var(--edge);border-radius:10px;background:var(--panel);color:inherit;font:inherit;outline:2px solid transparent}.secret input{padding-right:50px}input::placeholder{color:var(--muted);opacity:1}input::-ms-reveal{display:none}
@media(hover:hover){input:hover{border-color:var(--muted)}}input:focus{border-color:var(--focus);box-shadow:0 0 0 3px color-mix(in srgb,var(--focus) 18%,transparent)}
input[aria-invalid=true]{border-color:var(--down)}input[aria-invalid=true]:focus{box-shadow:0 0 0 3px color-mix(in srgb,var(--down) 18%,transparent)}
.eye{position:absolute;inset:1px 1px 1px auto;display:grid;place-items:center;width:46px;padding:0;border:0;border-radius:9px;background:none;color:var(--muted);cursor:pointer}@media(hover:hover){.eye:hover{color:var(--text)}}.eye:focus-visible{outline-offset:-4px}.eye[aria-pressed=false] .open,.eye[aria-pressed=true] .shut{display:none}
small,.why{display:block;margin-top:5px;font-size:13px;line-height:1.45}small{color:var(--muted)}.why{color:var(--down)}.why:not(:has(>span:not([hidden]))){margin:0}.field:has([aria-invalid=true]) small{display:none}.why>span{animation:in .18s ease-out}
.forgot{display:flex;justify-content:flex-end;margin-top:4px;font-size:14px;font-weight:500}.forgot a{display:inline-flex;align-items:center;min-height:36px}
.go{display:grid;place-items:center;width:100%;min-height:46px;margin-top:22px;padding:8px 18px;border:0;border-radius:10px;background:var(--accent);color:var(--on);font:inherit;font-weight:600;cursor:pointer}@media(hover:hover){.go:not([aria-busy]):hover{background:color-mix(in srgb,var(--accent) 88%,#000)}}.go:active{scale:.98}.forgot+.go{margin-top:12px}
.busy{display:none;align-items:center;gap:9px}.busy i{width:17px;height:17px;border:2px solid;border-right-color:transparent;border-radius:50%;animation:turn .9s linear infinite}.go[aria-busy=true]{cursor:default;scale:none}[aria-busy=true] .idle{display:none}[aria-busy=true] .busy{display:flex}
.google{margin-top:16px}.or{display:flex;align-items:center;gap:12px;color:var(--muted);font-size:13px;line-height:1.45}.or:before,.or:after{content:"";flex:1;height:1px;background:var(--line)}
.gbox{display:flex;justify-content:center;height:40px;margin-top:12px;color-scheme:light}.google>.busy{justify-content:center;height:40px;margin-top:12px;color:var(--muted);font-weight:500}.google[aria-busy=true] .gbox{display:none}.ask{overflow-wrap:anywhere}.ask b{color:var(--text);font-weight:600}
.other{margin-top:16px;text-align:center;font-size:14px}.other+.other{margin-top:6px}.other a{display:inline-block;padding:6px 4px;font-weight:500}
@keyframes in{from{opacity:0;translate:0 -4px}}@keyframes turn{to{rotate:1turn}}
body.km :is(h1,.lead){font-size:25px;line-height:1.6;letter-spacing:0}body.km :is(.note,.pitch p+p,.other,.msg,small,.why){line-height:1.75}
@media(min-width:761px){:root{--back:color-mix(in srgb,var(--focus) 5%,var(--shell))}
main{display:grid;grid-template-columns:44fr 56fr;min-height:660px;border-radius:20px;overflow:hidden;box-shadow:0 0 0 1px var(--line),0 24px 60px -24px #0f172a40}
aside{--dlow:#f8fafc;--financial:#2dd4bf;--focus:#8ab4ff;position:relative;padding:36px 40px;background:linear-gradient(#002742,#00203c 38%,#00233d 70%,#001d33);color:#f8fafc}
.pitch{position:relative;margin-top:48px;max-width:320px}.lead{font-size:30px;line-height:1.28;font-weight:700;letter-spacing:-.02em;text-wrap:balance}.pitch p+p{margin-top:14px;max-width:300px;color:#d5e1ec;font-size:16px;line-height:1.6;text-wrap:balance}
.art{position:absolute;inset:auto 0 0;display:block;width:100%;height:auto}.name{position:relative;z-index:1}
.side{display:flex;flex-direction:column;gap:14px;min-width:0;padding:20px 40px 28px}.back{margin-left:8px;padding-left:16px;position:relative}.back:before{content:"";position:absolute;left:0;top:12px;bottom:12px;width:1px;background:var(--edge)}}
@media(min-width:761px) and (max-width:980px){body{padding:16px}aside{padding:28px 24px}.name{gap:10px}.pitch{margin-top:36px}.lead{font-size:26px}body.km .lead{font-size:22px}.pitch p+p{font-size:15px}.side{padding:16px 28px 24px}}
@media(min-width:761px) and (max-height:730px){body{padding:12px 24px}main{min-height:min(660px,100dvh - 24px)}aside{padding-top:26px}.pitch{margin-top:28px}.side{gap:4px;padding:10px 40px 16px}.sign{margin-top:14px}.field{margin-top:12px}label{margin-bottom:4px}input{height:42px}.go{min-height:44px;margin-top:16px}.other{margin-top:10px}}
/* A phone on its side: clear of the notch. */
@media(min-width:761px) and (max-height:500px){body{padding-inline:max(24px,env(safe-area-inset-left),env(safe-area-inset-right))}}
/* Register with Google's button has the most in it: in a low window its rows move closer, so that the whole form stays in view. */
@media(min-width:761px) and (max-height:820px){.more .side{gap:6px;padding-block:14px 18px}.more .sign{margin-top:14px}.more .field{margin-top:11px}.more input{height:44px}.more .google{margin-top:12px}.more .gbox{margin-top:8px}}
@media(min-width:761px) and (max-height:730px){.more .side{gap:2px;padding-block:8px 12px}.more .sign{margin-top:8px}.more .field{margin-top:8px}.more label{margin-bottom:3px}.more input{height:40px}.more .go{min-height:42px;margin-top:12px}.more .google{margin-top:8px}.more .gbox{margin-top:6px}.more .other{margin-top:4px}}
@media(max-width:760px){:root{--back:${BARS.light};--panel:#fafcff;--soft:#edf3f9;--text:#10243b;--muted:#64748b;--line:#dbe5ee;--focus:#0052ff;--accent:#0052ff;--field:#f8fafc;--edge:#cbd8e5;--glass:#fafcffeb;--rim:#ffffff;--ring:#c4d6e4b3;--drop:#1a42662e;--glow:#00a3a81f;--candle:#007d8340;--chip:color-mix(in srgb,var(--accent) 14%,var(--back))}
:root[data-theme=midnight]{--back:${BARS.midnight};--panel:#102c42;--soft:#1a3a52;--text:#fff;--muted:#b0c0cf;--line:#2b4a61;--focus:#00d9d0;--accent:#0052ff;--field:#061827;--edge:#46647d;--glass:#102c42e0;--rim:#ffffff14;--ring:#00d9d01f;--drop:#00060d99;--glow:#00d9d01a;--candle:#00d9d038;--chip:var(--soft)}
:root[data-theme=emerald]{--back:${BARS.emerald};--panel:#13201f;--soft:#1b2b2a;--text:#ecf7f4;--muted:#a3b9b6;--line:#294140;--focus:#4fe0b8;--accent:#2bd4a6;--field:#0a1112;--edge:#46635f;--glass:#13201fe0;--rim:#ffffff12;--ring:#2bd4a61f;--drop:#00060599;--glow:#2bd4a617;--candle:#2bd4a633;--chip:var(--soft)}
body{position:relative;isolation:isolate;padding:0;background:radial-gradient(420px 300px at 92% 40px,var(--glow),transparent),radial-gradient(460px 340px at 4% 100%,var(--glow),transparent),var(--back)}
body:before,body:after{content:"";position:absolute;z-index:-1;inset-inline:0;max-height:100%;aspect-ratio:1488/1250;-webkit-mask:url(/art/auth-candles.svg) 0 0/100% 100%;mask:url(/art/auth-candles.svg) 0 0/100% 100%}body:before{top:0;background:linear-gradient(transparent 24px,var(--candle) 110px)}body:after{bottom:0;background:var(--candle)}
/* The header keeps its place, the card stands in the middle of what is left of the visible screen. --gap is the least space above and below it: with
   less room than the card needs, it starts right below the header and the page scrolls. Signing in then still fits a window of 664 px (an iPhone with
   the bars of Safari) without scrolling. */
main{--gap:8px;display:grid;grid-template:"home name lang" auto "room room room" 1fr/auto 1fr auto;row-gap:var(--gap);align-items:center;max-width:472px;min-height:100dvh;margin:0 auto;padding:max(12px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) calc(var(--gap) + env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));background:none}aside,.side,.tools{display:contents}.pitch,.art,.back{display:none}
/* The arrow: a circle of 36 px in a target of 44, its edge in line with the card, as far from the logo as the logo is from the name. */
a.home{grid-area:home;display:grid;place-items:center;width:44px;height:44px;margin:0 6px 0 -4px;padding:4px;border-radius:50%;background:var(--chip) content-box;color:var(--text)}a.home:focus-visible{outline-offset:-2px}@media(hover:hover){a.home:hover{background-color:color-mix(in srgb,var(--focus) 12%,var(--chip))}}a.home:active{background-color:color-mix(in srgb,var(--focus) 20%,var(--chip));scale:.94}
.name{grid-area:name;justify-self:start;min-height:44px;gap:10px}.name img{width:36px;height:36px}.lang{grid-area:lang;font-size:14px;font-weight:500}.lang button,summary{min-height:44px}.room{grid-area:room;max-width:none;margin:0;padding:20px;border:1px solid var(--rim);border-radius:20px;background:var(--glass);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 0 0 1px var(--ring),0 24px 48px -20px var(--drop);animation:in .18s ease-out}
h1{font-size:26px}body.km h1{font-size:24px}.note{text-wrap:balance}.sign{margin-top:18px}.field{margin-top:14px}label{margin-bottom:6px}input,.go{height:48px;font-size:16px}input{background:var(--field);scroll-margin:88px 0 112px}.forgot a{min-height:44px}.go{box-shadow:0 10px 22px -12px var(--accent)}.other{margin-top:10px}.other a{padding-block:12px}.other+.other{margin-top:0}.room>:last-child{margin-bottom:-8px}
/* Create an account: the card stands 24 to 32 px below the header on ordinary phones, less on low ones, and never closer to the end of the page than that.
   svh is the height with the bars of the browser in view, so nothing moves when they slide away. The page is never centred: it scrolls from the top. */
.new{--gap:24px;padding-bottom:calc(max(24px,var(--gap)) + env(safe-area-inset-bottom))}.new .room{align-self:start}@supports(height:1svh){.new{--gap:clamp(16px,3.7svh,32px)}}
/* What the browser fills in by itself keeps the colours of the theme. */
input:autofill,input:autofill:hover{-webkit-text-fill-color:var(--text);caret-color:var(--text);box-shadow:inset 0 0 0 48px var(--field)}input:autofill:focus{box-shadow:inset 0 0 0 48px var(--field),0 0 0 3px color-mix(in srgb,var(--focus) 18%,transparent)}}
@media(max-width:760px) and (prefers-contrast:more){:root,:root[data-theme]{--edge:var(--muted);--glass:var(--panel);--candle:transparent}}
/* Arrow, brand and language in one row: with less room the language moves together first, then the brand gets smaller, last the globe goes. */
@media(max-width:381px){summary{gap:4px;padding:0 0 0 4px}.globe{width:16px;height:16px}}
@media(max-width:359px){.name{font-size:20px;gap:8px}.name img{width:32px;height:32px}a.home{margin-right:4px}}
@media(max-width:345px){body.km h1{font-size:21px}}@media(max-width:339px){.globe{display:none}}
@media(pointer:coarse){input{font-size:16px}}`;

const GOOGLE_SCRIPT = "https://accounts.google.com/gsi/client";
const script = (google: boolean) => `(() => {
  const form = document.querySelector("form.sign"), go = form.querySelector(".go"), lang = document.querySelector(".lang");
  const inputs = [...form.querySelectorAll(".field input")], eyes = [...form.querySelectorAll(".eye")];
  const password = form.elements.password, confirm = form.elements.confirm;
  let sent = false, down = false, redraw = () => {};
  form.noValidate = true; // the messages below replace the browser's own, in the language of the page
  const wrong = (i) => {
    if (!(i.closest(".secret") ? i.value : i.value.trim())) return "empty";
    if (i.name === "email") return /${EMAIL.source}/.test(i.value.trim().toLowerCase()) ? "" : "bad-email";
    if (i === confirm) return i.value === password.value ? "" : "password-mismatch";
    return i === password && confirm && (i.value.length < ${PASSWORD_MIN} || i.value.length > ${PASSWORD_MAX}) ? "bad-password" : "";
  };
  const show = (i, code) => {
    code ? i.setAttribute("aria-invalid", "true") : i.removeAttribute("aria-invalid");
    for (const s of i.closest(".field").querySelectorAll(".why > span")) s.hidden = s.dataset.for !== code;
    return code;
  };
  const red = (i) => i.getAttribute("aria-invalid") === "true";
  for (const i of inputs) {
    i.addEventListener("input", () => {
      if (red(i)) show(i, wrong(i));
      else if (i === confirm && !password.value.startsWith(i.value)) show(i, "password-mismatch");
      if (i === password && confirm && confirm.value) show(confirm, wrong(confirm));
    });
    // A message that appears moves what is below it. While a button or a link is being pressed it waits, or the press would miss.
    i.addEventListener("blur", () => {
      const look = () => i.value && document.activeElement !== i && !sent && show(i, wrong(i));
      down ? addEventListener("pointerup", () => setTimeout(look), { once: true }) : look();
    });
  }
  addEventListener("pointerdown", () => { down = true; }, true);
  for (const e of ["pointerup", "pointercancel"]) addEventListener(e, () => { down = false; }, true);

  const reveal = (eye, on) => {
    const i = document.getElementById(eye.getAttribute("aria-controls")), at = [i.selectionStart, i.selectionEnd];
    i.type = on ? "text" : "password";
    if (document.activeElement === i) i.setSelectionRange(...at);
    eye.setAttribute("aria-pressed", String(on));
  };
  for (const eye of eyes) {
    eye.hidden = false;
    eye.addEventListener("mousedown", (e) => e.preventDefault()); // the field keeps the cursor and the phone its keyboard
    eye.addEventListener("click", () => reveal(eye, eye.getAttribute("aria-pressed") !== "true"));
  }

  const busy = (on) => {
    sent = on;
    on ? go.setAttribute("aria-busy", "true") : go.removeAttribute("aria-busy");
  };
  form.addEventListener("submit", (e) => {
    if (sent) return e.preventDefault();
    const bad = inputs.filter((i) => show(i, wrong(i)));
    if (bad.length) {
      e.preventDefault();
      return bad[0].focus();
    }
    for (const eye of eyes) reveal(eye, false); // a shown password would be kept by the browser like any other text
    busy(true);
    setTimeout(() => busy(false), 20000); // no answer, or the person stopped it: the button works again
  });
  addEventListener("pageshow", (e) => { if (e.persisted) busy(false); });

  // The page has both languages already, so nothing that was typed is lost. The website reads the same two places.
  for (const b of lang.querySelectorAll("button")) b.addEventListener("click", (e) => {
    e.preventDefault();
    const l = b.value;
    document.cookie = "atc_lang=" + l + "; path=/; max-age=31536000; samesite=lax";
    try { localStorage.setItem("atc:khmer", String(l === "km")); } catch {}
    document.documentElement.lang = document.body.className = l;
    for (const i of inputs) i.placeholder = i.dataset[l];
    for (const o of lang.querySelectorAll("button")) o === b ? o.setAttribute("aria-current", "true") : o.removeAttribute("aria-current");
    lang.open = false;
    lang.querySelector("summary").focus();
    redraw();
  });
  addEventListener("click", (e) => { if (!lang.contains(e.target)) lang.open = false; });
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !lang.open) return;
    lang.open = false;
    lang.querySelector("summary").focus();
  });
${google ? WITH_GOOGLE : ""}})();`;
const WITH_GOOGLE = `
  // Google's own button. Google shows its window, and hands over a signed token; the server checks it and decides everything.
  const part = document.querySelector(".google"), box = part.querySelector(".gbox"), away = part.querySelector(".msg"), carry = part.querySelector("form");
  let words = "", ready = "", drawn = ""; // the language that was asked for, the one that is here, and what the button was drawn for
  const wait = (on) => {
    sent = on;
    on ? part.setAttribute("aria-busy", "true") : part.removeAttribute("aria-busy");
  };
  const usable = (on) => { box.hidden = !on; away.hidden = on; };
  const id = () => window.google?.accounts?.id;
  // Without a button there is only the message. A button that is there already goes on working, in its old language.
  const failed = () => { drawn ? ready = words : usable(false); };
  redraw = () => {
    const l = document.documentElement.lang, width = Math.min(400, Math.floor(box.clientWidth)), now = l + width;
    if (l !== words) return load(l);
    if (l !== ready || !width || now === drawn) return;
    drawn = now;
    box.replaceChildren();
    id().renderButton(box, { type: "standard", theme: "outline", size: "large", text: "continue_with", shape: "rectangular", logo_alignment: "center", width, locale: l });
  };
  // The words of the button come from the address of Google's script (hl), not from "locale" alone: another language, the script again.
  const load = (l) => {
    const s = document.createElement("script"), late = setTimeout(() => { if (words === l) failed(); }, 10000);
    words = l;
    s.async = false; // two changes in a row: the scripts run in this order, so the last one stays
    s.src = "${GOOGLE_SCRIPT}?hl=" + l;
    s.onerror = () => { clearTimeout(late); s.remove(); if (words === l) failed(); };
    s.onload = () => {
      clearTimeout(late);
      s.remove();
      if (words !== l) return;
      try {
        id().initialize({
          client_id: part.dataset.client,
          nonce: part.dataset.nonce,
          ux_mode: "popup",
          context: confirm ? "signup" : "signin",
          auto_select: false,
          callback: ({ credential }) => {
            if (sent || !credential) return;
            wait(true);
            carry.elements.credential.value = credential;
            carry.submit();
            carry.elements.credential.value = ""; // on its way; it is kept nowhere in the page
            setTimeout(() => wait(false), 20000);
          },
        });
        ready = l;
        drawn = "";
        usable(true);
        redraw();
      } catch { failed(); }
    };
    document.head.append(s);
  };
  part.hidden = false;
  redraw();
  new ResizeObserver(redraw).observe(part);
  addEventListener("pageshow", (e) => { if (e.persisted) wait(false); });
`;
