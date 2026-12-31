import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoUser } from "@/db/schema";
import { SSO_SESSION_COOKIE, verifySsoSession } from "@/lib/ssoCrypto";
import LoginClient from "./LoginClient";

export const dynamic = "force-dynamic";

export default async function SsoLoginPage({ searchParams }) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SSO_SESSION_COOKIE)?.value;
  const session = await verifySsoSession(token);

  if (session?.sub) {
    const user = await db.query.ssoUser.findFirst({
      where: eq(ssoUser.id, session.sub),
      columns: { id: true, isActive: true },
    });

    if (user && user.isActive) {
      const resolvedParams = await searchParams;
      const nextParam = typeof resolvedParams?.next === "string" ? resolvedParams.next : "/";
      const safeNext =
        nextParam.startsWith("/") && !nextParam.startsWith("//") && !nextParam.startsWith("/login")
          ? nextParam
          : "/";
      redirect(safeNext);
    }
  }

  return <LoginClient />;
}
