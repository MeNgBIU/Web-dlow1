// The admin area: /admin/login, and /admin with its sections. Every request checks the role on the server, again for every
// button. What the pages show: lib/server/admin.ts. The role itself is given only on the owner's PC (scripts/account.mjs).
import * as acc from "@/lib/server/accounts";
import { approvalId, SECTIONS, section, type Section } from "@/lib/server/admin";
import { accountsEnabled, cookieFrom, formFromHere, isAdmin, localAuthEnabled, sessionCookie, userFrom } from "@/lib/server/auth";
import { audit, getDb } from "@/lib/server/db";
import { syncDue } from "@/lib/server/econ";
import { html, page, say } from "@/lib/server/html";
import { clientIp } from "@/lib/server/limit";
import { approvals, endAllSessions, endLease, setApproval } from "@/lib/server/mt5host";
import { marketNews } from "@/lib/server/news";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ view?: string[] }> };

const go = (to: string, cookie?: string) => {
  const headers = new Headers({ Location: to, "Cache-Control": "no-store" });
  if (cookie !== undefined) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
};
const PROBLEM: Record<string, [km: string, en: string]> = {
  "bad-login": ["អ៊ីមែល ឬលេខសម្ងាត់មិនត្រឹមត្រូវ", "The email or password is not correct."],
  "bad-email": ["អ៊ីមែលមិនត្រឹមត្រូវ", "That email address is not valid."],
  "too-many": ["ព្យាយាមច្រើនដងពេក។ សូមរង់ចាំ 15 នាទី", "Too many attempts. Please wait 15 minutes."],
  "not-admin": ["គណនីនេះជា User ធម្មតា មិនមែន Admin ទេ។ សូមចូលតាមទំព័រ User។", "This account is a normal user, not an admin. Please use the user sign-in."],
};

function loginPage(error: string | null = null, status = 200) {
  return page(
    "Admin sign-in",
    html`<section class="card"><span class="badge">ADMIN</span><h1>${say("ចូលជា Admin", "Admin sign-in")}</h1>
<p>${say("សម្រាប់ម្ចាស់គេហទំព័រប៉ុណ្ណោះ។ ប្រើអ៊ីមែល និងលេខសម្ងាត់គេហទំព័រ មិនមែនលេខសម្ងាត់ MT5 ទេ។", "For the site owner only. Use your website email and password, not an MT5 password.")}</p>
${error && html`<p class="msg err" role="alert">${say(...(PROBLEM[error] || (["មានបញ្ហា។ សូមព្យាយាមម្ដងទៀត", "Something went wrong. Please try again."] as const)))}</p>`}
${
  accountsEnabled() &&
  html`<form method="post" action="/admin/login">
<label>${say("អ៊ីមែល", "Email")}<input name="email" type="email" autocomplete="username" required></label>
<label>${say("លេខសម្ងាត់", "Password")}<input name="password" type="password" autocomplete="current-password" required></label>
<button class="full">${say("ចូលជា Admin", "Sign in as admin")}</button></form>`
}
${localAuthEnabled() && html`<nav><a href="/signin-with-chatgpt?return_to=%2Fadmin">Local test sign-in</a></nav>`}
${!accountsEnabled() && !localAuthEnabled() && html`<p class="msg err">${say("ការចូលគណនីមិនទាន់បើកទេ", "Accounts are not turned on here.")}</p>`}</section>
<section class="card"><h2>${say("មិនមែន Admin?", "Not an admin?")}</h2><nav><a href="/account/login">${say("ចូលជា User", "User sign-in")}</a><a href="/">${say("ត្រឡប់ទៅគេហទំព័រ", "Back to the website")}</a></nav></section>`,
    { status },
  );
}

/** The signed-in admin, or the answer for everyone else. */
async function admin(req: Request) {
  const user = userFrom(req);
  if (!user) return { refused: go("/admin/login") };
  if (isAdmin(user)) return { user };
  return {
    refused: await page(
      "Admin",
      html`<section class="card"><h1>Admin</h1><p class="msg err">${say("សម្រាប់ Admin ប៉ុណ្ណោះ។ អ្នកកំពុងចូលជា User។", "For admins only. You are signed in as a user.")}</p><nav><a href="/admin/login">${say("ចូលជា Admin", "Admin sign-in")}</a><a href="/">${say("ត្រឡប់ទៅគេហទំព័រ", "Back to the website")}</a></nav></section>`,
      { status: 403 },
    ),
  };
}

export async function GET(req: Request, { params }: Ctx) {
  const view = (await params).view?.join("/") || "overview";
  if (view === "login") return isAdmin(userFrom(req)) ? go("/admin") : loginPage();
  const { refused } = await admin(req);
  if (refused) return refused;
  if (!Object.hasOwn(SECTIONS, view)) return go("/admin");
  return section(view as Section, new URL(req.url).searchParams.get("done"));
}

export async function POST(req: Request, { params }: Ctx) {
  const view = (await params).view?.join("/") || "overview";
  if (!formFromHere(req)) return new Response("Forbidden", { status: 403 });
  if (Number(req.headers.get("content-length") || 0) > 4000) return new Response("Too large", { status: 413 });
  if (view === "login") {
    const form = await req.formData().catch(() => null);
    try {
      const u = await acc.signIn({ email: form?.get("email"), password: form?.get("password") }, clientIp(req));
      if (!isAdmin(u)) {
        audit(u.id, "admin-login-refused");
        return loginPage("not-admin", 403); // the right password of a normal user opens nothing here
      }
      const old = cookieFrom(req);
      if (old?.startsWith("s.")) acc.closeSession(old);
      return go("/admin", sessionCookie(req, acc.openSession(u.id)));
    } catch (e) {
      const code = e instanceof acc.AccountError ? e.code : "unknown";
      return loginPage(code, code === "too-many" ? 429 : code === "bad-login" ? 401 : code === "unknown" ? 500 : 400);
    }
  }
  const { refused, user } = await admin(req);
  if (refused) return refused;
  const form = await req.formData().catch(() => null);
  const value = (k: string) => String(form?.get(k) || "");
  const done = (code: string) => go(`/admin${Object.hasOwn(SECTIONS, view) && view !== "overview" ? "/" + view : ""}?done=${code}`);
  const what = value("do");

  if (what === "end-session") {
    if (!endLease(value("lease"))) return done("gone");
    audit(user!.id, "admin-ended-session", value("lease"));
    return done("ended");
  }
  if (what === "disable" || what === "enable" || what === "sign-out") {
    // Other admins, and the admin's own account, are changed only on the owner's PC.
    const u = acc.account(value("user"));
    if (!u || u.role === "admin") return done("refused");
    if (what !== "sign-out") getDb().prepare("UPDATE users SET status = ?, updated = ? WHERE id = ?").run(what === "disable" ? "disabled" : "active", Date.now(), u.id);
    if (what !== "enable") acc.closeAllSessions(u.id);
    if (what === "disable") endAllSessions(u.id, "session-expired");
    audit(user!.id, "admin-user-" + what, u.id);
    return done("saved");
  }
  if (what === "approve" || what === "unapprove") {
    const a = what === "approve" ? { user: value("user"), server: value("server"), login: value("login").trim() } : approvals()?.find((p) => approvalId(p) === value("approval"));
    if (!a) return done("gone");
    const r = setApproval(a, what === "approve");
    if (r !== "ok") return done(r === "file" ? "file" : "bad-approval");
    audit(user!.id, "admin-mt5-" + what, a.user + " " + a.server); // never the MT5 login
    return done("saved");
  }
  if (what === "refresh-news") {
    void syncDue(true);
    await marketNews(true);
    return done("saved");
  }
  return done("refused");
}
