// The signed-in person's own account, for the page "My account". Who that is comes from the session cookie alone.
// GET   the profile, whether the address is confirmed, the number of open sessions
// POST  {do: "name", name} | {do: "password", current, next} | {do: "verify-mail"}
// A password is never part of an answer. MT5 passwords have nothing to do with this route.
import { AccountError, account, changePassword, googleOf, mailEnabled, openSession, person, rename, sendVerification, sessionCount, siteOrigin } from "@/lib/server/accounts";
import { sameOrigin, sessionCookie, userFrom, workspaceOf } from "@/lib/server/auth";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200, cookie?: string) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", ...(cookie ? { "Set-Cookie": cookie } : {}) } });

function view(id: string, name: string) {
  const u = account(id);
  return {
    workspace: workspaceOf({ id, name }),
    person: person({ id, name: u?.name ?? name }),
    // A test sign-in or an access code of the pilot has no address, no password and no list of sessions.
    account: u ? { verified: !!u.email_verified, mail: mailEnabled(), sessions: sessionCount(id), google: googleOf(id) } : null,
  };
}

export async function GET(req: Request) {
  const user = userFrom(req);
  return user ? json(view(user.id, user.name)) : json({ error: "sign-in required" }, 401);
}

export async function POST(req: Request) {
  const user = userFrom(req);
  if (!user) return json({ error: "sign-in required" }, 401);
  if (!sameOrigin(req, "account")) return json({ error: "forbidden" }, 403);
  if (Number(req.headers.get("content-length") || 0) > 4000) return json({ error: "bad-request" }, 413);
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return json({ error: "bad-request" }, 400);
  // A page that is still open after another person signed in must not write into their account.
  if (b.workspace !== workspaceOf(user)) return json({ error: "other-account" }, 409);
  if (!account(user.id)) return json({ error: "no-account" }, 403);
  try {
    if (b.do === "name") {
      rename(user.id, b.name);
      return json(view(user.id, user.name));
    }
    if (b.do === "password") {
      await changePassword(user.id, b.current, b.next); // signs every browser out, so this one gets a new session
      const cookie = sessionCookie(req, openSession(user.id));
      return json(view(user.id, user.name), 200, cookie);
    }
    if (b.do === "verify-mail") return sendVerification(user.id, siteOrigin(req)) ? json({ sent: true }) : json({ error: "not-sent" }, 429);
  } catch (e) {
    const code = e instanceof AccountError ? e.code : "unknown";
    return json({ error: code === "bad-login" ? "wrong-password" : code }, code === "too-many" ? 429 : code === "unknown" ? 500 : 400);
  }
  return json({ error: "bad-request" }, 400);
}
