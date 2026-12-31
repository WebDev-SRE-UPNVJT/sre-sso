import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoUser } from "@/db/schema";
import { recordAdminAudit, requireActiveAdmin } from "@/lib/session";
import { normalizeRole } from "@/lib/roles";
import { syncPortalUserFields, syncUserToPortal } from "@/lib/portalSync";

export const dynamic = "force-dynamic";

function serializeUser(u) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    npm: u.npm,
    accountType: normalizeRole(u.accountType),
    isActive: Boolean(u.isActive),
    isSuperAdmin: Boolean(u.isSuperAdmin),
    lastLoginAt: u.lastLoginAt,
    createdAt: u.createdAt,
  };
}

export async function GET() {
  const admin = await requireActiveAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await db
    .select({
      id: ssoUser.id,
      email: ssoUser.email,
      name: ssoUser.name,
      npm: ssoUser.npm,
      accountType: ssoUser.accountType,
      isActive: ssoUser.isActive,
      isSuperAdmin: ssoUser.isSuperAdmin,
      lastLoginAt: ssoUser.lastLoginAt,
      createdAt: ssoUser.createdAt,
    })
    .from(ssoUser)
    .orderBy(desc(ssoUser.createdAt));

  return NextResponse.json(users.map(serializeUser));
}

export async function POST(req) {
  const admin = await requireActiveAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const npm = body.npm ? String(body.npm).trim() : null;
    const accountType = normalizeRole(body.accountType);

    // Only an existing Super Admin can grant isSuperAdmin
    const isSuperAdmin = Boolean(admin.isSuperAdmin) && accountType === "ADMIN" && Boolean(body.isSuperAdmin);

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        { error: "Nama, email, dan password (minimal 6 karakter) wajib diisi." },
        { status: 400 }
      );
    }

    const existing = await db.query.ssoUser.findFirst({
      where: sql`LOWER(${ssoUser.email}) = ${email}`,
      columns: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Email ini sudah terdaftar di SSO." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [created] = await db
      .insert(ssoUser)
      .values({
        name,
        email,
        passwordHash,
        npm,
        accountType,
        isSuperAdmin,
        isActive: true,
      })
      .returning({
        id: ssoUser.id,
        email: ssoUser.email,
        name: ssoUser.name,
        npm: ssoUser.npm,
        accountType: ssoUser.accountType,
        isActive: ssoUser.isActive,
        isSuperAdmin: ssoUser.isSuperAdmin,
        lastLoginAt: ssoUser.lastLoginAt,
        createdAt: ssoUser.createdAt,
      });

    await syncUserToPortal({
      ssoUserId: created.id,
      email: created.email,
      name: created.name,
      passwordHash,
      npm: created.npm,
      accountType: created.accountType,
      isActive: created.isActive,
    });

    await recordAdminAudit({
      actor: admin,
      action: "CREATE_USER",
      targetType: "sso_user",
      targetId: created.id,
      details: {
        email: created.email,
        accountType: created.accountType,
        isSuperAdmin: created.isSuperAdmin,
      },
      req,
    });

    return NextResponse.json({ success: true, user: serializeUser(created) }, { status: 201 });
  } catch (error) {
    console.error("[admin/users POST]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  const admin = await requireActiveAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "ID user wajib diisi." }, { status: 400 });
    }

    const target = await db.query.ssoUser.findFirst({
      where: eq(ssoUser.id, id),
    });
    if (!target) {
      return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });
    }

    if (target.isSuperAdmin && !admin.isSuperAdmin) {
      return NextResponse.json(
        { error: "Hanya Super Admin yang dapat mengubah akun Super Admin." },
        { status: 403 }
      );
    }

    if (id === admin.id && body.isActive === false) {
      return NextResponse.json(
        { error: "Anda tidak dapat menonaktifkan akun Anda sendiri." },
        { status: 400 }
      );
    }

    const updates = { updatedAt: new Date() };
    let shouldBumpTokenVersion = false;

    if (body.isActive !== undefined) {
      updates.isActive = Boolean(body.isActive);
      if (!updates.isActive) shouldBumpTokenVersion = true;
    }
    if (body.accountType !== undefined) {
      const nextRole = normalizeRole(body.accountType);
      if (id === admin.id && nextRole !== "ADMIN" && !target.isSuperAdmin) {
        return NextResponse.json(
          { error: "Anda tidak dapat menurunkan role akun Anda sendiri." },
          { status: 400 }
        );
      }
      updates.accountType = nextRole;
      if (nextRole !== normalizeRole(target.accountType)) {
        shouldBumpTokenVersion = true;
      }
    }

    let newHash = null;
    if (body.newPassword && String(body.newPassword).length >= 6) {
      newHash = await bcrypt.hash(String(body.newPassword), 10);
      updates.passwordHash = newHash;
      shouldBumpTokenVersion = true;
    }

    if (shouldBumpTokenVersion) {
      updates.tokenVersion = sql`${ssoUser.tokenVersion} + 1`;
    }

    const [updated] = await db
      .update(ssoUser)
      .set(updates)
      .where(eq(ssoUser.id, id))
      .returning({
        id: ssoUser.id,
        email: ssoUser.email,
        name: ssoUser.name,
        npm: ssoUser.npm,
        accountType: ssoUser.accountType,
        isActive: ssoUser.isActive,
        isSuperAdmin: ssoUser.isSuperAdmin,
        lastLoginAt: ssoUser.lastLoginAt,
        createdAt: ssoUser.createdAt,
      });

    await syncPortalUserFields({
      ssoUserId: updated.id,
      email: updated.email,
      isActive: body.isActive !== undefined ? updated.isActive : undefined,
      accountType: body.accountType !== undefined ? updated.accountType : undefined,
      passwordHash: newHash,
    });

    await recordAdminAudit({
      actor: admin,
      action: "UPDATE_USER",
      targetType: "sso_user",
      targetId: updated.id,
      details: {
        email: updated.email,
        ...(body.accountType !== undefined ? { accountType: updated.accountType } : {}),
        ...(body.isActive !== undefined ? { isActive: updated.isActive } : {}),
        ...(newHash ? { passwordResetByAdmin: true } : {}),
      },
      req,
    });

    return NextResponse.json({ success: true, user: serializeUser(updated) });
  } catch (error) {
    console.error("[admin/users PATCH]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
