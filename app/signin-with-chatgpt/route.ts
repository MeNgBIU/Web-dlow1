// LOCAL TEST MODE sign-in. This is NOT "Sign in with ChatGPT": the real integration only exists on the
// published site. Here a developer can sign in as a local test user or as the local test owner (publisher).
// With ATC_PILOT_AUTH=1, invited pilot members can sign in with their private access code.
import { closeSession } from "@/lib/server/accounts";
import { accountsEnabled, cookieFrom, LOCAL_OWNER, localAuthEnabled, makeSession, pilotAuthEnabled, pilotByCode, safeReturn, sessionCookie } from "@/lib/server/auth";
import { html, page as frame, say, type Raw } from "@/lib/server/html";
import { clientIp, limited } from "@/lib/server/limit";

export const dynamic = "force-dynamic";

const page = (body: Raw, status = 200) => frame(localAuthEnabled() ? "Local test sign-in" : "Sign in", html`<section class="card">${body}</section>`, { status });

const pilotForm = (ret: string, failed = false) => html`<h1>${say("ចូលគណនី", "Sign in")}</h1>
<p>${say("សម្រាប់សមាជិកសាកល្បងដែលបានអញ្ជើញ។ នេះមិនមែនលេខសម្ងាត់ MT5 ទេ។", "For invited pilot members. This is not your MT5 password.")}</p>
${failed && html`<p class="msg err" role="alert">${say("លេខកូដមិនត្រឹមត្រូវ", "That access code is not valid.")}</p>`}
<form method="post" action="/signin-with-chatgpt"><input type="hidden" name="return_to" value="${ret}">
<label>Access code<input name="code" type="password" autocomplete="current-password" required placeholder="ATM-…"></label>
<button class="full" name="as" value="pilot">${say("ចូល", "Sign in")}</button></form>
<form method="post" action="/signin-with-chatgpt"><input type="hidden" name="return_to" value="${ret}"><button class="o full" name="as" value="signout">${say("ចាកចេញ", "Sign out")}</button></form>`;

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const back = safeReturn(q.get("return_to"));
  // Everyone signs in at /account. Members from before the email accounts find the form for their access code at ?code=1.
  if (!localAuthEnabled() && accountsEnabled() && !(pilotAuthEnabled() && q.has("code")))
    return new Response(null, { status: 303, headers: { Location: "/account/login?return_to=" + encodeURIComponent(back), "Cache-Control": "no-store" } });
  if (!localAuthEnabled() && pilotAuthEnabled()) return page(pilotForm(back));
  if (!localAuthEnabled())
    return page(
      html`<span class="badge err">Sign-in not configured</span><h1>Sign-in unavailable</h1><p>This build has no sign-in provider. Writes are disabled until one is configured.</p><a class="b" href="${back}">Back</a>`,
      503,
    );
  return page(html`<span class="badge err">LOCAL TEST MODE</span>
<h1>Local test sign-in</h1>
<p>This is not ChatGPT sign-in. It exists only in this local copy so records and broker publishing can be tested. No password is used.</p>
<form method="post" action="/signin-with-chatgpt"><input type="hidden" name="return_to" value="${back}">
<button class="full" name="as" value="user">Continue as local test user</button>
<button class="o full" name="as" value="owner">Continue as local test owner (broker publisher)</button>
<button class="o full" name="as" value="signout">Sign out</button></form>${accountsEnabled() && html`<nav><a href="/account/login">Sign in with an email account</a></nav>`}`);
}

export async function POST(req: Request) {
  if (!localAuthEnabled() && !pilotAuthEnabled() && !accountsEnabled()) return new Response("Sign-in not configured", { status: 503 });
  const origin = req.headers.get("origin");
  // "Origin: null" (a sandboxed page) and unreadable values are refused like any other site.
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== req.headers.get("host"))) return new Response("Forbidden", { status: 403 });
  const form = await req.formData();
  const back = safeReturn(String(form.get("return_to") || "/"));
  const as = String(form.get("as"));
  const headers = new Headers({ Location: back, "Cache-Control": "no-store" });
  if (as === "signout") {
    const cookie = cookieFrom(req);
    if (cookie?.startsWith("s.")) closeSession(cookie);
    headers.append("Set-Cookie", sessionCookie(req, ""));
  } else if (as === "pilot") {
    if (limited("code|" + clientIp(req), 20, 15 * 60e3)) return page(pilotForm(back, true), 429);
    const user = pilotByCode(String(form.get("code") || ""));
    if (!user) return page(pilotForm(back, true), 401);
    headers.append("Set-Cookie", sessionCookie(req, makeSession(user)));
  } else {
    if (!localAuthEnabled()) return new Response("Forbidden", { status: 403 });
    const user = as === "owner" ? { id: LOCAL_OWNER, name: "Local test owner" } : { id: "local-user", name: "Local test user" };
    headers.append("Set-Cookie", sessionCookie(req, makeSession(user)));
  }
  return new Response(null, { status: 303, headers });
}
