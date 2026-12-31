import { sql as pgSql } from "drizzle-orm";
import { db } from "@/lib/db";
import { normalizeRole } from "@/lib/roles";

const SSO_TO_PORTAL_ROLE = {
  ADMIN: "SUPER_ADMIN",
  OFFICER: "STAFF",
  MENTOR: "MENTOR",
  MEMBER: "MEMBER",
};

async function resolvePortalRoleId(accountType) {
  const ssoRole = normalizeRole(accountType);
  const portalRoleName = SSO_TO_PORTAL_ROLE[ssoRole] || "MEMBER";

  const rows = await db.execute(pgSql`
    SELECT "id", UPPER("name") AS "name"
    FROM "public"."role"
    WHERE UPPER("name") IN (${portalRoleName}, 'MEMBER')
  `);

  const list = Array.isArray(rows) ? rows : rows?.rows || [];
  const exact = list.find((r) => r.name === portalRoleName);
  if (exact?.id) return Number(exact.id);
  const fallback = list.find((r) => r.name === "MEMBER");
  return fallback?.id ? Number(fallback.id) : null;
}

/**
 * Sync an SSO user into public."user" (Portal Utama) in the same database.
 * Silently no-ops if public."user" / public."role" does not exist in standalone deployments.
 */
export async function syncUserToPortal({
  ssoUserId,
  email,
  name,
  passwordHash,
  npm = null,
  accountType = "MEMBER",
  isActive = true,
}) {
  try {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanNpm = npm ? String(npm).trim() : null;
    const cleanSub = ssoUserId ? String(ssoUserId) : null;
    if (!cleanEmail || !name || !passwordHash) return { synced: false };

    const roleId = await resolvePortalRoleId(accountType);
    if (!roleId) return { synced: false, reason: "NO_PORTAL_ROLE" };

    const existingRows = await db.execute(pgSql`
      SELECT "id"
      FROM "public"."user"
      WHERE (${cleanSub}::text IS NOT NULL AND "ssoSub" = ${cleanSub})
         OR LOWER("email") = ${cleanEmail}
      LIMIT 1
    `);
    const existing = (Array.isArray(existingRows) ? existingRows : existingRows?.rows || [])[0];

    if (existing?.id) {
      await db.execute(pgSql`
        UPDATE "public"."user"
        SET
          "name" = ${name},
          "email" = ${cleanEmail},
          "password" = ${passwordHash},
          "npm" = ${cleanNpm},
          "roleId" = ${roleId},
          "isActive" = ${Boolean(isActive)},
          "ssoSub" = COALESCE(${cleanSub}, "ssoSub"),
          "updatedAt" = NOW()
        WHERE "id" = ${existing.id}
      `);
      return { synced: true, action: "updated" };
    }

    await db.execute(pgSql`
      INSERT INTO "public"."user" (
        "name",
        "email",
        "password",
        "npm",
        "isActive",
        "roleId",
        "totalPoints",
        "createdAt",
        "updatedAt",
        "mustChangePassword",
        "ssoSub"
      ) VALUES (
        ${name},
        ${cleanEmail},
        ${passwordHash},
        ${cleanNpm},
        ${Boolean(isActive)},
        ${roleId},
        0,
        NOW(),
        NOW(),
        false,
        ${cleanSub}
      )
    `);
    return { synced: true, action: "inserted" };
  } catch (err) {
    // Gracefully skip if standalone DB without public."user"
    console.warn("[sre-sso][portalSync] syncUserToPortal skipped:", err?.message || err);
    return { synced: false, error: err?.message };
  }
}

export async function syncPortalPassword({ ssoUserId, email, passwordHash }) {
  try {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanSub = ssoUserId ? String(ssoUserId) : null;
    if (!cleanEmail || !passwordHash) return;

    await db.execute(pgSql`
      UPDATE "public"."user"
      SET
        "password" = ${passwordHash},
        "ssoSub" = COALESCE("ssoSub", ${cleanSub}),
        "updatedAt" = NOW()
      WHERE (${cleanSub}::text IS NOT NULL AND "ssoSub" = ${cleanSub})
         OR LOWER("email") = ${cleanEmail}
    `);
  } catch (err) {
    console.warn("[sre-sso][portalSync] syncPortalPassword skipped:", err?.message || err);
  }
}

export async function syncPortalUserFields({
  ssoUserId,
  email,
  isActive,
  accountType,
  passwordHash,
}) {
  try {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanSub = ssoUserId ? String(ssoUserId) : null;
    if (!cleanEmail) return;

    const roleId = accountType !== undefined ? await resolvePortalRoleId(accountType) : null;

    if (roleId !== null && isActive !== undefined && passwordHash) {
      await db.execute(pgSql`
        UPDATE "public"."user"
        SET "roleId" = ${roleId}, "isActive" = ${Boolean(isActive)}, "password" = ${passwordHash}, "updatedAt" = NOW()
        WHERE (${cleanSub}::text IS NOT NULL AND "ssoSub" = ${cleanSub}) OR LOWER("email") = ${cleanEmail}
      `);
    } else if (roleId !== null && isActive !== undefined) {
      await db.execute(pgSql`
        UPDATE "public"."user"
        SET "roleId" = ${roleId}, "isActive" = ${Boolean(isActive)}, "updatedAt" = NOW()
        WHERE (${cleanSub}::text IS NOT NULL AND "ssoSub" = ${cleanSub}) OR LOWER("email") = ${cleanEmail}
      `);
    } else if (roleId !== null) {
      await db.execute(pgSql`
        UPDATE "public"."user"
        SET "roleId" = ${roleId}, "updatedAt" = NOW()
        WHERE (${cleanSub}::text IS NOT NULL AND "ssoSub" = ${cleanSub}) OR LOWER("email") = ${cleanEmail}
      `);
    } else if (isActive !== undefined) {
      await db.execute(pgSql`
        UPDATE "public"."user"
        SET "isActive" = ${Boolean(isActive)}, "updatedAt" = NOW()
        WHERE (${cleanSub}::text IS NOT NULL AND "ssoSub" = ${cleanSub}) OR LOWER("email") = ${cleanEmail}
      `);
    } else if (passwordHash) {
      await syncPortalPassword({ ssoUserId, email: cleanEmail, passwordHash });
    }
  } catch (err) {
    console.warn("[sre-sso][portalSync] syncPortalUserFields skipped:", err?.message || err);
  }
}
