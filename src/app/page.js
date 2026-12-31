import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoClient, ssoUser } from "@/db/schema";
import { SSO_SESSION_COOKIE, verifySsoSession } from "@/lib/ssoCrypto";
import {
  canAccessClient,
  isAdminUser,
  normalizeAllowedRoles,
  normalizeRole,
  parseJsonArray,
} from "@/lib/roles";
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

  const role = normalizeRole(user.accountType);
  const admin = isAdminUser(user);

  const allClients = await db.query.ssoClient.findMany({
    orderBy: [desc(ssoClient.createdAt)],
  });

  const normalizedClients = allClients.map((c) => ({
    id: c.id,
    clientId: c.clientId,
    name: c.name,
    description: c.description,
    launchUrl: c.launchUrl,
    redirectUris: parseJsonArray(c.redirectUris, []),
    allowedAccountTypes: normalizeAllowedRoles(c.allowedAccountTypes),
    showInLauncher: Boolean(c.showInLauncher),
    isActive: Boolean(c.isActive),
  }));

  const visibleClients = normalizedClients
    .filter((c) => c.isActive)
    .filter((c) => c.showInLauncher || admin)
    .filter((c) => canAccessClient(user, c));

  return (
    <LauncherClient
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        npm: user.npm,
        accountType: role,
        isSuperAdmin: Boolean(user.isSuperAdmin),
        isAdmin: admin,
      }}
      initialClients={visibleClients}
      initialAllClients={admin ? normalizedClients : []}
    />
  );
}
