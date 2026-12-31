import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoClient, ssoUser } from "@/db/schema";
import { SSO_SESSION_COOKIE, verifySsoSession } from "@/lib/ssoCrypto";
import LauncherClient from "./LauncherClient";

export const dynamic = "force-dynamic";

export default async function SsoLauncherPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SSO_SESSION_COOKIE)?.value;
  const session = await verifySsoSession(token);

  if (!session?.sub) {
    redirect("/login");
  }

  const user = await db.query.ssoUser.findFirst({
    where: eq(ssoUser.id, session.sub),
  });

  if (!user || !user.isActive) {
    redirect("/login");
  }

  const allClients = await db.query.ssoClient.findMany({
    where: eq(ssoClient.isActive, true),
    orderBy: [desc(ssoClient.createdAt)],
  });

  const visibleClients = allClients
    .filter((c) => c.showInLauncher || user.isSuperAdmin)
    .filter((c) => {
      if (user.isSuperAdmin) return true;
      const allowed = Array.isArray(c.allowedAccountTypes) ? c.allowedAccountTypes : ["ALL"];
      return allowed.includes("ALL") || allowed.includes(user.accountType);
    })
    .map((c) => ({
      id: c.id,
      clientId: c.clientId,
      name: c.name,
      description: c.description,
      launchUrl: c.launchUrl,
      allowedAccountTypes: c.allowedAccountTypes,
      showInLauncher: c.showInLauncher,
    }));

  return (
    <LauncherClient
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        npm: user.npm,
        accountType: user.accountType,
        isSuperAdmin: user.isSuperAdmin,
      }}
      initialClients={visibleClients}
    />
  );
}
