import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoLoginLog, ssoUser } from "@/db/schema";
import { SSO_SESSION_COOKIE, signSsoSession } from "@/lib/ssoCrypto";

export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json({ error: "Email dan password wajib diisi." }, { status: 400 });
    }

    const ipAddress = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

    const found = await db.query.ssoUser.findFirst({
      where: sql`LOWER(${ssoUser.email}) = ${email}`,
    });

    if (!found) {
      await db.insert(ssoLoginLog).values({ email, status: "FAILED", ipAddress });
      return NextResponse.json({ error: "Email atau password tidak sesuai." }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, found.passwordHash);
    if (!valid) {
      await db.insert(ssoLoginLog).values({ userId: found.id, email, status: "FAILED", ipAddress });
      return NextResponse.json({ error: "Email atau password tidak sesuai." }, { status: 401 });
    }

    if (!found.isActive) {
      await db.insert(ssoLoginLog).values({ userId: found.id, email, status: "FAILED", ipAddress });
      return NextResponse.json({ error: "Akun Anda sedang dinonaktifkan." }, { status: 403 });
    }

    await db
      .update(ssoUser)
      .set({ lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(ssoUser.id, found.id));

    await db.insert(ssoLoginLog).values({ userId: found.id, email, status: "SUCCESS", ipAddress });

    const token = await signSsoSession(found);
    const res = NextResponse.json({
      success: true,
      user: {
        id: found.id,
        email: found.email,
        name: found.name,
        accountType: found.accountType,
        isSuperAdmin: found.isSuperAdmin,
      },
    });

    res.cookies.set(SSO_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });

    return res;
  } catch (error) {
    console.error("[api/auth/login]", error);
    return NextResponse.json({ error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
