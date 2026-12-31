import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoAdminAuditLog, ssoLoginLog } from "@/db/schema";
import { requireActiveAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireActiveAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [loginLogs, auditLogs] = await Promise.all([
    db
      .select({
        id: ssoLoginLog.id,
        email: ssoLoginLog.email,
        status: ssoLoginLog.status,
        clientId: ssoLoginLog.clientId,
        ipAddress: ssoLoginLog.ipAddress,
        createdAt: ssoLoginLog.createdAt,
      })
      .from(ssoLoginLog)
      .orderBy(desc(ssoLoginLog.createdAt))
      .limit(100),
    db
      .select({
        id: ssoAdminAuditLog.id,
        actorEmail: ssoAdminAuditLog.actorEmail,
        action: ssoAdminAuditLog.action,
        targetType: ssoAdminAuditLog.targetType,
        targetId: ssoAdminAuditLog.targetId,
        details: ssoAdminAuditLog.details,
        ipAddress: ssoAdminAuditLog.ipAddress,
        createdAt: ssoAdminAuditLog.createdAt,
      })
      .from(ssoAdminAuditLog)
      .orderBy(desc(ssoAdminAuditLog.createdAt))
      .limit(60),
  ]);

  return NextResponse.json({ loginLogs, auditLogs });
}
