import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import App from "@/components/App";
import { accountsEnabled, COOKIE, readSession } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

/** "My account": the same website with its menu and header, opened on this page. Only for someone who is signed in. */
export default async function AccountPage() {
  if (!readSession((await cookies()).get(COOKIE)?.value)) redirect(accountsEnabled() ? "/account/login" : "/signin-with-chatgpt");
  return <App />;
}
