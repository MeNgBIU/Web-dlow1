// LOCAL TEST MODE sign-in. This is NOT "Sign in with ChatGPT": the real integration only exists on the
// published site. Here a developer can sign in as a local test user or as the local test owner (publisher).
// With ATC_PILOT_AUTH=1, invited pilot members can sign in with their private access code.
import { COOKIE, LOCAL_OWNER, localAuthEnabled, makeSession, pilotAuthEnabled, pilotByCode, safeReturn } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

const page = (body: string, status = 200) =>
  new Response(
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${localAuthEnabled() ? "Local test sign-in" : "Sign in"} · Angkor Trading Community</title>
<style>body{font:16px system-ui,sans-serif;background:#f3f6fb;color:#132344;display:grid;place-items:center;min-height:100vh;margin:0}
main{background:#fff;border:1px solid #dfe6f0;border-radius:16px;padding:28px;max-width:440px}
.badge{display:inline-block;background:#ffedf1;color:#d43952;font-weight:700;border-radius:8px;padding:4px 10px;font-size:13px}
button,a.b{display:block;width:100%;margin-top:12px;padding:12px;border-radius:10px;border:1px solid #2062ee;background:#2062ee;color:#fff;font:inherit;cursor:pointer;text-align:center;text-decoration:none}
input{box-sizing:border-box;width:100%;margin-top:6px;padding:12px;border:1px solid #dfe6f0;border-radius:10px;font:inherit}.err{color:#d43952}button.o{background:#fff;color:#2062ee}p{color:#61718b;line-height:1.5}</style></head><body><main>${body}</main></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Frame-Options": "DENY" } },
  );

const pilotForm = (ret: string, failed = false) => `<h1>ចូលគណនី · Sign in</h1>
<p>សម្រាប់សមាជិកសាកល្បងដែលបានអញ្ជើញ។ នេះមិនមែនលេខសម្ងាត់ MT5 ទេ។<br>For invited pilot members. This is not your MT5 password.</p>
${failed ? '<p class="err">លេខកូដមិនត្រឹមត្រូវ · That access code is not valid.</p>' : ""}
<form method="post"><input type="hidden" name="return_to" value="${ret}">
<label>Access code<input name="code" type="password" autocomplete="current-password" required placeholder="ATM-…"></label>
<button name="as" value="pilot">ចូល · Sign in</button></form>
<form method="post"><input type="hidden" name="return_to" value="${ret}"><button class="o" name="as" value="signout">ចាកចេញ · Sign out</button></form>`;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

export async function GET(req: Request) {
  const back = safeReturn(new URL(req.url).searchParams.get("return_to"));
  if (!localAuthEnabled() && pilotAuthEnabled()) return page(pilotForm(esc(back)));
  if (!localAuthEnabled())
    return page(
      `<span class="badge">Sign-in not configured</span><h1>Sign-in unavailable</h1><p>This build has no sign-in provider. Writes are disabled until one is configured.</p><a class="b" href="${back.replace(/"/g, "")}">Back</a>`,
      503,
    );
  const ret = back.replace(/"/g, "&quot;");
  return page(`<span class="badge">LOCAL TEST MODE</span>
<h1>Local test sign-in</h1>
<p>This is not ChatGPT sign-in. It exists only in this local copy so records and broker publishing can be tested. No password is used.</p>
<form method="post"><input type="hidden" name="return_to" value="${ret}">
<button name="as" value="user">Continue as local test user</button>
<button class="o" name="as" value="owner">Continue as local test owner (broker publisher)</button>
<button class="o" name="as" value="signout">Sign out</button></form>`);
}

export async function POST(req: Request) {
  if (!localAuthEnabled() && !pilotAuthEnabled()) return new Response("Sign-in not configured", { status: 503 });
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) return new Response("Forbidden", { status: 403 });
  const form = await req.formData();
  const back = safeReturn(String(form.get("return_to") || "/"));
  const as = String(form.get("as"));
  const headers = new Headers({ Location: back, "Cache-Control": "no-store" });
  const https = new URL(req.url).protocol === "https:" || /^https:/.test(process.env.ATC_MT5_PUBLIC_ORIGIN || "");
  const secure = https && !localAuthEnabled() ? "; Secure" : new URL(req.url).protocol === "https:" ? "; Secure" : "";
  if (as === "signout") headers.append("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
  else if (as === "pilot") {
    const user = pilotByCode(String(form.get("code") || ""));
    if (!user) return page(pilotForm(esc(back), true), 401);
    headers.append("Set-Cookie", `${COOKIE}=${encodeURIComponent(makeSession(user))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${secure}`);
  } else {
    if (!localAuthEnabled()) return new Response("Forbidden", { status: 403 });
    const user = as === "owner" ? { id: LOCAL_OWNER, name: "Local test owner" } : { id: "local-user", name: "Local test user" };
    headers.append("Set-Cookie", `${COOKIE}=${encodeURIComponent(makeSession(user))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${secure}`);
  }
  return new Response(null, { status: 303, headers });
}
