// Website account pages: login, register, google (drawn in lib/server/authPages.ts), forgot, reset, verify. Plain forms, no script needed.
// google: Google's signed token arrives here, and an account that already has the address is connected here after its password.
// "My account" itself is app/account/page.tsx; what it reads and changes goes through app/api/account.
// GET shows a page and never changes anything. POST works only from this site's own pages.
import * as acc from "@/lib/server/accounts";
import { accountsEnabled, cookieFrom, formFromHere, privateCookie, safeReturn, sessionCookie, userFrom } from "@/lib/server/auth";
import { link, linkPage, loginPage, problem, registerPage } from "@/lib/server/authPages";
import { audit } from "@/lib/server/db";
import { GoogleError, importPicture, NONCE_COOKIE, readIdToken } from "@/lib/server/google";
import { html, page, say } from "@/lib/server/html";
import { clientIp, limited } from "@/lib/server/limit";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ view: string[] }> };

const oops = (code: string | null) => code && html`<p class="msg err" role="alert">${say(...problem(code))}</p>`;
const email = html`<label>${say("អ៊ីមែល", "Email")}<input name="email" type="email" autocomplete="username" required></label>`;
const newPassword = html`<label>${say("លេខសម្ងាត់ថ្មី", "New password")}<input name="password" type="password" autocomplete="new-password" minlength="10" maxlength="128" required></label><small>${say("យ៉ាងតិច 10 តួ", "At least 10 characters")}</small>`;
const goBack = (to: string) => html`<a href="${to}">${say("ត្រឡប់ទៅគេហទំព័រ", "Back to the website")}</a>`;
const signInLink = html`<nav><a href="/account/login">${say("ចូលគណនី", "Sign in")}</a></nav>`;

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

const go = (to: string, ...set: string[]) => {
  const headers = new Headers({ Location: to, "Cache-Control": "no-store" });
  for (const cookie of set) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
};

/** Holds the request to connect Google while the password is asked for. Sent to these two addresses only. */
const ASK = "atc_google_ask";
const askCookie = (req: Request, token: string) => privateCookie(req, ASK, token, 600, "/account/google");
const STATUS: Record<string, number> = { "too-many": 429, unknown: 500, "bad-login": 401, "google-failed": 401, "google-away": 503, "google-disabled": 403, "google-password-only": 403, "google-other": 403, "google-unverified": 403 };

/** Google's answer: a session, the question for the password, or the sign-in page with the reason. */
async function google(req: Request, token: FormDataEntryValue | null, back: string, ip: string) {
  // Whatever happens, this nonce is used up: the next page gets a new one.
  const refuse = (code: string) => loginPage(req, back, { code, status: STATUS[code] ?? 400 }, { fresh: true });
  try {
    if (limited("google-ip|" + ip, 30, 15 * 60e3)) return refuse("too-many");
    const g = await readIdToken(token, cookieFrom(req, NONCE_COOKIE));
    const r = acc.signInWithGoogle(g, ip, acc.siteOrigin(req));
    const used = privateCookie(req, NONCE_COOKIE, "", 0, "/account");
    if ("ask" in r) return go("/account/google" + (back === "/" ? "" : "?return_to=" + encodeURIComponent(back)), used, askCookie(req, r.ask));
    if (r.made) await importPicture(r.user.id, g.picture);
    return go(back, sessionCookie(req, acc.openSession(r.user.id)), used);
  } catch (e) {
    if (e instanceof acc.AccountError) return refuse(e.code);
    if (!(e instanceof GoogleError)) return refuse("unknown");
    audit(null, "login-failed", "google-" + e.reason); // the reason only, nothing from the token
    return refuse(e.away ? "google-away" : e.reason === "unverified" ? "google-unverified" : "google-failed");
  }
}

export async function GET(req: Request, { params }: Ctx) {
  const view = (await params).view.join("/");
  const q = new URL(req.url).searchParams;
  const back = safeReturn(q.get("return_to"));
  const user = userFrom(req);
  if (!accountsEnabled()) return page("Account", html`<section class="card"><h1>${say("គណនី", "Account")}</h1>${oops("disabled")}<nav>${goBack("/")}</nav></section>`, { status: 404 });
  if (view === "login") return user ? go(back) : loginPage(req, back);
  if (view === "register") return user ? go(back) : registerPage(req, back);
  if (view === "google") {
    const owner = acc.googleRequest(cookieFrom(req, ASK));
    return owner ? linkPage(req, back, owner) : go(user ? back : link("login", back));
  }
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
  const view = (await params).view.join("/");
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
  if (view === "google") return google(req, value("credential"), back, ip);
  try {
    if (view === "login") return go(back, sessionCookie(req, acc.openSession((await acc.signIn({ email: value("email"), password: value("password") }, ip)).id)));
    if (view === "register")
      return go(back, sessionCookie(req, acc.openSession((await acc.register({ email: value("email"), name: value("name"), password: value("password"), confirm: value("confirm") }, ip, acc.siteOrigin(req))).id)));
    if (view === "google/connect") return go(back, sessionCookie(req, acc.openSession((await acc.connectGoogle(cookieFrom(req, ASK), value("password"), ip)).id)), askCookie(req, ""));
    if (view === "forgot") {
      acc.forgot(value("email"), ip, acc.siteOrigin(req));
      return forgotPage(null, true);
    }
    if (view === "reset") return go("/account", sessionCookie(req, acc.openSession((await acc.reset(value("token"), value("password"))).id)));
    if (view === "verify") {
      acc.verifyEmail(value("token"));
      return page("Confirm email", html`<section class="card"><h1 class="ok">${say("បានផ្ទៀងផ្ទាត់អ៊ីមែល", "Email confirmed")}</h1><nav><a href="/account">${say("គណនី", "Account")}</a></nav></section>`);
    }
    if (!user?.id.startsWith("user-")) return go("/account/login");
    if (view === "logout-all") {
      acc.closeAllSessions(user.id);
      return go("/", sessionCookie(req, ""));
    }
  } catch (e) {
    const code = e instanceof acc.AccountError ? e.code : "unknown";
    const status = STATUS[code] ?? 400;
    // What was typed stays, except the passwords.
    if (view === "login" || view === "register")
      return (view === "login" ? loginPage : registerPage)(req, back, { code, status, email: String(value("email") ?? ""), name: String(value("name") ?? "") });
    if (view === "google/connect") {
      // A wrong password can be typed again. Everything else ends the request.
      const owner = code === "bad-login" || code === "too-many" ? acc.googleRequest(cookieFrom(req, ASK)) : undefined;
      return owner ? linkPage(req, back, owner, { code: code === "bad-login" ? "wrong-password" : code, status }) : loginPage(req, back, { code, status }, { cookies: [askCookie(req, "")] });
    }
    if (view === "forgot") return forgotPage(code, false, status);
    if (view === "reset") return resetPage(String(value("token") || ""), code, status);
    return page("Account", html`<section class="card"><h1>${say("គណនី", "Account")}</h1>${oops(code)}<nav><a href="/account">${say("ត្រឡប់", "Back")}</a></nav></section>`, { status });
  }
  return new Response("Not found", { status: 404 });
}
