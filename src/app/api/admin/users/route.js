import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoUser } from "@/db/schema";
import { SSO_SESSION_COOKIE, verifySsoSession } from "@/lib/ssoCrypto";
import { isAdminUser, normalizeRole } from "@/lib/roles";
import { syncPortalUserFields, syncUserToPortal } from "@/lib/portalSync";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SSO_SESSION_COOKIE)?.value;
  const session = await verifySsoSession(token);
  if (!session?.sub) return null;

  const current = await db.query.ssoUser.findFirst({
    where: eq(ssoUser.id, session.sub),
  });
  if (!current || !current.isActive || !isAdminUser(current)) return null;
  return current;
}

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
  const admin = await requireAdmin();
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
  const admin = await requireAdmin();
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
    const isSuperAdmin = accountType === "ADMIN" && Boolean(body.isSuperAdmin);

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

    return NextResponse.json({ success: true, user: serializeUser(created) }, { status: 201 });
  } catch (error) {
    console.error("[admin/users POST]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  const admin = await requireAdmin();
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

    // Prevent admin from locking themselves out
    if (id === admin.id && body.isActive === false) {
      return NextResponse.json(
        { error: "Anda tidak dapat menonaktifkan akun Anda sendiri." },
        { status: 400 }
      );
    }

    const updates = { updatedAt: new Date() };
    if (body.isActive !== undefined) {
      updates.isActive = Boolean(body.isActive);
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
    }
    let newHash = null;
    if (body.newPassword && String(body.newPassword).length >= 6) {
      newHash = await bcrypt.hash(String(body.newPassword), 10);
      updates.passwordHash = newHash;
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

    return NextResponse.json({ success: true, user: serializeUser(updated) });
  } catch (error) {
    console.error("[admin/users PATCH]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
