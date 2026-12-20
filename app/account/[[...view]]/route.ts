// Website account pages: /account (profile), login, register, forgot, reset, verify. Plain forms, no script needed.
// GET shows a page and never changes anything. POST works only from this site's own pages.
import * as acc from "@/lib/server/accounts";
import { accountsEnabled, cookieFrom, formFromHere, isAdmin, pilotAuthEnabled, safeReturn, sessionCookie, userFrom } from "@/lib/server/auth";
import { accountViews } from "@/lib/server/broker";
import { html, page, say, type Raw } from "@/lib/server/html";
import { clientIp } from "@/lib/server/limit";
import { STATUS_TEXT } from "@/lib/status";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ view?: string[] }> };

const PROBLEM: Record<string, [km: string, en: string]> = {
  disabled: ["ការចុះឈ្មោះមិនទាន់បើកទេ", "Accounts are not turned on here."],
  "bad-email": ["អ៊ីមែលមិនត្រឹមត្រូវ", "That email address is not valid."],
  "bad-name": ["សូមបញ្ចូលឈ្មោះ", "Please enter a name."],
  "bad-password": ["លេខសម្ងាត់ត្រូវមាន 10 ទៅ 128 តួ", "The password must have 10 to 128 characters."],
  "weak-password": ["លេខសម្ងាត់ងាយទាយពេក", "That password is too easy to guess."],
  "email-in-use": ["អ៊ីមែលនេះមានគណនីរួចហើយ។ សូមចូលគណនី", "This email already has an account. Please sign in."],
  "bad-login": ["អ៊ីមែល ឬលេខសម្ងាត់មិនត្រឹមត្រូវ", "The email or password is not correct."],
  "too-many": ["ព្យាយាមច្រើនដងពេក។ សូមរង់ចាំ 15 នាទី", "Too many attempts. Please wait 15 minutes."],
  "bad-link": ["តំណនេះផុតកំណត់ ឬបានប្រើរួច", "This link has expired or was already used."],
  "no-mail": ["គេហទំព័រនេះមិនទាន់អាចផ្ញើអ៊ីមែលទេ។ សូមទាក់ទងម្ចាស់ដើម្បីទទួលតំណប្ដូរលេខសម្ងាត់", "This site cannot send email yet. Ask the owner for a reset link."],
};
const oops = (code: string | null) => code && html`<p class="msg err" role="alert">${say(...(PROBLEM[code] || (["មានបញ្ហា។ សូមព្យាយាមម្ដងទៀត", "Something went wrong. Please try again."] as const)))}</p>`;
const notMt5 = html`<p>${say("នេះជាគណនីគេហទំព័រ។ កុំប្រើលេខសម្ងាត់ MT5 នៅទីនេះ។", "This is your website account. Do not use an MT5 password here.")}</p>`;
const link = (view: string, back: string) => "/account/" + view + (back === "/" ? "" : "?return_to=" + encodeURIComponent(back));
const hidden = (back: string) => html`<input type="hidden" name="return_to" value="${back}">`;
const email = html`<label>${say("អ៊ីមែល", "Email")}<input name="email" type="email" autocomplete="username" required></label>`;
const newPassword = html`<label>${say("លេខសម្ងាត់ថ្មី", "New password")}<input name="password" type="password" autocomplete="new-password" minlength="10" maxlength="128" required></label><small>${say("យ៉ាងតិច 10 តួ", "At least 10 characters")}</small>`;
const goBack = (to: string) => html`<a href="${to}">${say("ត្រឡប់ទៅគេហទំព័រ", "Back to the website")}</a>`;
const signInLink = html`<nav><a href="/account/login">${say("ចូលគណនី", "Sign in")}</a></nav>`;

const loginPage = (back: string, error: string | null = null, status = 200) =>
  page(
    "Sign in",
    html`<section class="card"><h1>${say("ចូលគណនី", "Sign in")}</h1>${notMt5}${oops(error)}
<form method="post" action="/account/login">${hidden(back)}
${email}
<label>${say("លេខសម្ងាត់", "Password")}<input name="password" type="password" autocomplete="current-password" required></label>
<button class="full">${say("ចូល", "Sign in")}</button></form>
<nav><a href="/account/forgot">${say("ភ្លេចលេខសម្ងាត់?", "Forgot password?")}</a></nav></section>
<section class="card"><h2>${say("មិនទាន់មានគណនី?", "New here?")}</h2><nav><a href="${link("register", back)}">${say("បង្កើតគណនី", "Create an account")}</a>${goBack(back)}</nav></section>
${
  pilotAuthEnabled() &&
  html`<section class="card"><h2>${say("មាន Access code?", "Have an access code?")}</h2><form method="post" action="/signin-with-chatgpt">${hidden(back)}
<label>Access code<input name="code" type="password" autocomplete="off" required placeholder="ATM-…"></label><button class="o full" name="as" value="pilot">${say("ចូលដោយកូដ", "Use code")}</button></form></section>`
}`,
    { status },
  );

const registerPage = (back: string, error: string | null = null, status = 200) =>
  page(
    "Create an account",
    html`<section class="card"><h1>${say("បង្កើតគណនី", "Create an account")}</h1>${notMt5}${oops(error)}
<form method="post" action="/account/register">${hidden(back)}
<label>${say("ឈ្មោះ", "Name")}<input name="name" autocomplete="name" maxlength="60" required></label>
${email}
${newPassword}<button class="full">${say("បង្កើតគណនី", "Create account")}</button></form></section>
<section class="card"><h2>${say("មានគណនីរួចហើយ?", "Already have an account?")}</h2><nav><a href="${link("login", back)}">${say("ចូលគណនី", "Sign in")}</a>${goBack(back)}</nav></section>`,
    { status },
  );

const forgotPage = (error: string | null = null, done = false, status = 200) =>
  page(
    "Forgot password",
    html`<section class="card"><h1>${say("ភ្លេចលេខសម្ងាត់", "Forgot password")}</h1>${oops(error || (acc.mailEnabled() ? null : "no-mail"))}
${
  done
    ? html`<p class="msg ok" role="status">${say("បើអ៊ីមែលនេះមានគណនី យើងបានផ្ញើតំណហើយ", "If this email has an account, a link is on its way.")}</p>`
    : acc.mailEnabled() && html`<form method="post" action="/account/forgot">${email}<button class="full">${say("ផ្ញើតំណ", "Send link")}</button></form>`
}
${signInLink}</section>`,
    { status },
  );

const resetPage = (token: string, error: string | null = null, status = 200) =>
  page(
    "New password",
    html`<section class="card"><h1>${say("លេខសម្ងាត់ថ្មី", "New password")}</h1>${oops(error)}
${acc.tokenValid(token, "reset") ? html`<form method="post" action="/account/reset"><input type="hidden" name="token" value="${token}">${newPassword}<button class="full">${say("រក្សាទុក", "Save")}</button></form>` : !error && oops("bad-link")}
${signInLink}</section>`,
    { status },
  );

const when = (ms: number | null) => (ms ? new Date(ms).toLocaleString("en-GB", { timeZone: "Asia/Phnom_Penh", dateStyle: "medium", timeStyle: "short" }) : "—");

function profilePage(req: Request, error: string | null = null, note: Raw | null = null, cookie?: string) {
  const user = userFrom(req)!;
  const u = acc.account(user.id);
  const linked = accountViews(user.id);
  const places = acc.sessionCount(user.id);
  const rows: Raw[] = linked.map((c) => {
    const st = STATUS_TEXT[c.status];
    return html`<tr><td>${c.broker}<br><small>${c.server}</small></td><td>${c.account} · ${c.currency}</td><td><span class="badge ${st.tone === "good" ? "ok" : st.tone === "bad" ? "err" : ""}">${say(st.km, st.en)}</span></td><td>${when(c.lastSync)}</td></tr>`;
  });
  return page(
    "Account",
    html`<section class="card who"><i aria-hidden="true">${[...user.name.trim()][0]?.toUpperCase() || "?"}</i><div><h1>${user.name}</h1>
${
  u
    ? html`<p>${u.email} ${u.email_verified ? html`<span class="badge ok">${say("បានផ្ទៀងផ្ទាត់", "verified")}</span>` : html`<span class="badge">${say("មិនទាន់ផ្ទៀងផ្ទាត់", "not verified")}</span>`}</p>
${!u.email_verified && acc.mailEnabled() && html`<form method="post" action="/account/resend"><button class="o">${say("ផ្ញើតំណផ្ទៀងផ្ទាត់", "Send verification link")}</button></form>`}`
    : html`<p>${say("គណនីសាកល្បង", "Test or access-code account")}</p>`
}</div></section>
${note && html`<p class="msg ok" role="status">${note}</p>`}${oops(error)}
<div class="links"><a class="b" style="margin:0" href="/#calendar">${say("បើកប្រតិទិន P&L", "Open the P&L calendar")}</a>${isAdmin(user) && html`<nav><a href="/admin">${say("ផ្ទាំងគ្រប់គ្រង Admin", "Admin dashboard")}</a></nav>`}</div>
<section class="card"><h2>${say("គណនី MT5", "MT5 accounts")}</h2>
${rows.length ? html`<div class="scroll"><table><tr><th>Broker</th><th>${say("គណនី", "Account")}</th><th>${say("ស្ថានភាព", "Status")}</th><th>${say("សមកាលកម្ម", "Last sync")} (UTC+7)</th></tr>${rows}</table></div>` : html`<p>${say("មិនទាន់មានគណនី MT5 ទេ។", "No MT5 account yet.")}</p><nav><a href="/#accounts">${say("ភ្ជាប់គណនី MT5", "Connect an MT5 account")}</a></nav>`}</section>
${
  u &&
  html`<div class="two"><section class="card"><h2>${say("ព័ត៌មានផ្ទាល់ខ្លួន", "Profile")}</h2><form method="post" action="/account/profile"><label>${say("ឈ្មោះ", "Name")}<input name="name" maxlength="60" value="${u.name}" required></label><button class="o">${say("រក្សាទុក", "Save")}</button></form></section>
<section class="card"><h2>${say("ប្ដូរលេខសម្ងាត់", "Change password")}</h2><form method="post" action="/account/password"><label>${say("លេខសម្ងាត់បច្ចុប្បន្ន", "Current password")}<input name="current" type="password" autocomplete="current-password" required></label>${newPassword}<br><button class="o">${say("ប្ដូរ", "Change")}</button></form></section></div>`
}
<section class="card out"><h2>${say("ចាកចេញ", "Sign out")}</h2>
${u && html`<p>${say(`កំពុងចូលនៅលើ Browser ${places}។`, `Signed in on ${places} browser(s).`)}</p>`}
<p>${say("ការចាកចេញមិនបញ្ចប់ការភ្ជាប់ MT5 ទេ។ ចុច «ផ្ដាច់» ក្នុងទំព័រគណនី MT5 ដើម្បីបញ្ចប់វា។", "Signing out does not end an MT5 session. Use Disconnect on the MT5 accounts page for that.")}</p>
<div class="links"><form method="post" action="/account/logout"><button class="o">${say("ចាកចេញ", "Sign out")}</button></form>
${u && html`<form method="post" action="/account/logout-all"><button class="d">${say("ចាកចេញគ្រប់កន្លែង", "Sign out everywhere")}</button></form>`}</div></section>`,
    { status: error ? 400 : 200, cookie, size: "mid" },
  );
}

const go = (to: string, cookie?: string) => {
  const headers = new Headers({ Location: to, "Cache-Control": "no-store" });
  if (cookie !== undefined) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
};

/** Address used in emailed links. The Host header is trusted only on this PC. */
function siteOrigin(req: Request) {
  const set = process.env.ATC_MT5_PUBLIC_ORIGIN || "";
  if (/^https:\/\/[^/]+$/.test(set)) return set;
  const host = req.headers.get("host") || "";
  return /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? "http://" + host : "http://localhost:3000";
}

export async function GET(req: Request, { params }: Ctx) {
  const view = (await params).view?.join("/") || "";
  const q = new URL(req.url).searchParams;
  const back = safeReturn(q.get("return_to"));
  const user = userFrom(req);
  if (view === "") return user ? profilePage(req) : go(accountsEnabled() ? "/account/login" : "/signin-with-chatgpt");
  if (!accountsEnabled()) return page("Account", html`<section class="card"><h1>${say("គណនី", "Account")}</h1>${oops("disabled")}<nav>${goBack("/")}</nav></section>`, { status: 404 });
  if (view === "login") return user ? go(back) : loginPage(back);
  if (view === "register") return user ? go(back) : registerPage(back);
  if (view === "forgot") return forgotPage();
  if (view === "reset") return resetPage(q.get("token") || "");
  if (view === "verify") {
    const token = q.get("token") || "";
    // Mail scanners open links on their own, so opening the link changes nothing. The button does.
    return page(
      "Confirm email",
      html`<section class="card"><h1>${say("ផ្ទៀងផ្ទាត់អ៊ីមែល", "Confirm email")}</h1>${acc.tokenValid(token, "verify") ? html`<form method="post" action="/account/verify"><input type="hidden" name="token" value="${token}"><button class="full">${say("បញ្ជាក់", "Confirm")}</button></form>` : oops("bad-link")}</section>`,
    );
  }
  return page("Not found", html`<section class="card"><h1>${say("រកមិនឃើញទំព័រ", "Page not found")}</h1><nav><a href="/account">${say("គណនី", "Account")}</a>${goBack("/")}</nav></section>`, { status: 404 });
}

export async function POST(req: Request, { params }: Ctx) {
  const view = (await params).view?.join("/") || "";
  if (!formFromHere(req)) return new Response("Forbidden", { status: 403 });
  if (Number(req.headers.get("content-length") || 0) > 8000) return new Response("Too large", { status: 413 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response("Bad request", { status: 400 });
  const back = safeReturn(String(form.get("return_to") || "/"));
  const ip = clientIp(req);
  const user = userFrom(req);
  const value = (k: string) => form.get(k);
  if (view === "language") {
    // The language button on these pages: keeps the choice and returns to the page it was pressed on.
    const from = req.headers.get("referer") || "";
    const at = URL.canParse(from) ? new URL(from) : null;
    const to = at && /^\/(account|admin|signin-with-chatgpt)\b/.test(at.pathname) ? at.pathname + at.search : "/account";
    return go(to, `atc_lang=${value("lang") === "en" ? "en" : "km"}; Path=/; Max-Age=31536000; SameSite=Lax`);
  }
  if (view === "logout") {
    const cookie = cookieFrom(req);
    if (cookie?.startsWith("s.")) acc.closeSession(cookie);
    return go("/", sessionCookie(req, ""));
  }
  try {
    if (view === "login") return go(back, sessionCookie(req, acc.openSession((await acc.signIn({ email: value("email"), password: value("password") }, ip)).id)));
    if (view === "register")
      return go(back, sessionCookie(req, acc.openSession((await acc.register({ email: value("email"), name: value("name"), password: value("password") }, ip, siteOrigin(req))).id)));
    if (view === "forgot") {
      acc.forgot(value("email"), ip, siteOrigin(req));
      return forgotPage(null, true);
    }
    if (view === "reset") return go("/account", sessionCookie(req, acc.openSession((await acc.reset(value("token"), value("password"))).id)));
    if (view === "verify") {
      acc.verifyEmail(value("token"));
      return page("Confirm email", html`<section class="card"><h1 class="ok">${say("បានផ្ទៀងផ្ទាត់អ៊ីមែល", "Email confirmed")}</h1><nav><a href="/account">${say("គណនី", "Account")}</a></nav></section>`);
    }
    if (!user?.id.startsWith("user-")) return go("/account/login");
    if (view === "resend") {
      acc.sendVerification(user.id, siteOrigin(req));
      return profilePage(req, null, say("បានផ្ញើ", "Sent"));
    }
    if (view === "profile") {
      acc.rename(user.id, value("name"));
      return profilePage(req, null, say("បានរក្សាទុក", "Saved"));
    }
    if (view === "password") {
      await acc.changePassword(user.id, value("current"), value("password"));
      return go("/account", sessionCookie(req, acc.openSession(user.id)));
    }
    if (view === "logout-all") {
      acc.closeAllSessions(user.id);
      return go("/", sessionCookie(req, ""));
    }
  } catch (e) {
    const code = e instanceof acc.AccountError ? e.code : "unknown";
    const status = code === "too-many" ? 429 : code === "unknown" ? 500 : code === "bad-login" ? 401 : 400;
    if (view === "login") return loginPage(back, code, status);
    if (view === "register") return registerPage(back, code, status);
    if (view === "forgot") return forgotPage(code, false, status);
    if (view === "reset") return resetPage(String(value("token") || ""), code, status);
    if (user) return profilePage(req, code);
    return page("Account", html`<section class="card"><h1>${say("គណនី", "Account")}</h1>${oops(code)}<nav><a href="/account">${say("ត្រឡប់", "Back")}</a></nav></section>`, { status });
  }
  return new Response("Not found", { status: 404 });
}
