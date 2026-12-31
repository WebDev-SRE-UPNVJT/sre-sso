import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoAdminAuditLog, ssoUser } from "@/db/schema";
import { SSO_SESSION_COOKIE, verifySsoSession } from "@/lib/ssoCrypto";
import { isAdminUser } from "@/lib/roles";

export async function getActiveSsoUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SSO_SESSION_COOKIE)?.value;
  const session = await verifySsoSession(token);
  if (!session?.sub) return null;

  const user = await db.query.ssoUser.findFirst({
    where: eq(ssoUser.id, session.sub),
  });
  if (!user || !user.isActive) return null;

  const sessionTv = Number(session.tv ?? 1);
  const currentTv = Number(user.tokenVersion ?? 1);
  if (sessionTv !== currentTv) return null;

  return user;
}

export async function requireActiveAdmin() {
  const user = await getActiveSsoUser();
  if (!user || !isAdminUser(user)) return null;
  return user;
}

export function getClientIp(req) {
  return req?.headers?.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
}

export async function recordAdminAudit({
  actor,
  action,
  targetType,
  targetId = null,
  details = null,
  req = null,
}) {
  try {
    await db.insert(ssoAdminAuditLog).values({
      actorUserId: actor?.id || null,
      actorEmail: actor?.email || "unknown",
      action,
      targetType,
      targetId: targetId ? String(targetId) : null,
      details,
      ipAddress: getClientIp(req),
    });
  } catch (err) {
    console.warn("[sre-sso][audit] failed to write admin audit log:", err?.message || err);
  }
}
