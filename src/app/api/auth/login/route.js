import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoLoginLog, ssoUser } from "@/db/schema";
import { getClientIp } from "@/lib/session";
import { SSO_SESSION_COOKIE, signSsoSession } from "@/lib/ssoCrypto";

export const dynamic = "force-dynamic";

const WINDOW_MINUTES = 15;
const MAX_EMAIL_FAILURES = 8;
const MAX_IP_FAILURES = 20;

export async function POST(req) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json({ error: "Email dan password wajib diisi." }, { status: 400 });
    }

    const ipAddress = getClientIp(req);
    const windowStart = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000);

    const [{ count: emailFailCount }] = await db
      .select({ count: sql`COUNT(*)::int` })
      .from(ssoLoginLog)
      .where(
        and(
          sql`LOWER(${ssoLoginLog.email}) = ${email}`,
          eq(ssoLoginLog.status, "FAILED"),
          gte(ssoLoginLog.createdAt, windowStart)
        )
      );

    if (Number(emailFailCount) >= MAX_EMAIL_FAILURES) {
      return NextResponse.json(
        { error: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${WINDOW_MINUTES} menit.` },
        { status: 429, headers: { "Retry-After": String(WINDOW_MINUTES * 60) } }
      );
    }

    if (ipAddress) {
      const [{ count: ipFailCount }] = await db
        .select({ count: sql`COUNT(*)::int` })
        .from(ssoLoginLog)
        .where(
          and(
            eq(ssoLoginLog.ipAddress, ipAddress),
            eq(ssoLoginLog.status, "FAILED"),
            gte(ssoLoginLog.createdAt, windowStart)
          )
        );

      if (Number(ipFailCount) >= MAX_IP_FAILURES) {
        return NextResponse.json(
          { error: `Terlalu banyak percobaan login gagal dari jaringan ini. Coba lagi dalam ${WINDOW_MINUTES} menit.` },
          { status: 429, headers: { "Retry-After": String(WINDOW_MINUTES * 60) } }
        );
      }
    }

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
