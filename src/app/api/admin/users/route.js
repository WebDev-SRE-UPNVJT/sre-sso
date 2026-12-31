import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoUser } from "@/db/schema";
import { SSO_SESSION_COOKIE, verifySsoSession } from "@/lib/ssoCrypto";

export const dynamic = "force-dynamic";

async function requireSuperAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SSO_SESSION_COOKIE)?.value;
  const session = await verifySsoSession(token);
  if (!session?.sub) return null;

  const current = await db.query.ssoUser.findFirst({
    where: eq(ssoUser.id, session.sub),
  });
  if (!current || !current.isActive || !current.isSuperAdmin) return null;
  return current;
}

export async function GET() {
  const admin = await requireSuperAdmin();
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

  return NextResponse.json(users);
}

export async function POST(req) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const npm = body.npm ? String(body.npm).trim() : null;
    const accountType = ["MEMBER", "STAFF", "ADMIN"].includes(String(body.accountType || "").toUpperCase())
      ? String(body.accountType).toUpperCase()
      : "MEMBER";
    const isSuperAdmin = Boolean(body.isSuperAdmin);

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

    return NextResponse.json({ success: true, user: created }, { status: 201 });
  } catch (error) {
    console.error("[admin/users POST]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "ID user wajib diisi." }, { status: 400 });
    }

    const updates = { updatedAt: new Date() };
    if (body.isActive !== undefined) updates.isActive = Boolean(body.isActive);
    if (body.accountType && ["MEMBER", "STAFF", "ADMIN"].includes(String(body.accountType).toUpperCase())) {
      updates.accountType = String(body.accountType).toUpperCase();
    }
    if (body.newPassword && String(body.newPassword).length >= 6) {
      updates.passwordHash = await bcrypt.hash(String(body.newPassword), 10);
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

    if (!updated) {
      return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ success: true, user: updated });
  } catch (error) {
    console.error("[admin/users PATCH]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
