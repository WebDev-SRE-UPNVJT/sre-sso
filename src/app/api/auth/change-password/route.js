import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoLoginLog, ssoUser } from "@/db/schema";
import { getActiveSsoUser, getClientIp } from "@/lib/session";
import { SSO_SESSION_COOKIE, signSsoSession } from "@/lib/ssoCrypto";
import { syncPortalPassword } from "@/lib/portalSync";

export const dynamic = "force-dynamic";

const WINDOW_MINUTES = 15;
const MAX_PWD_FAILURES = 5;

export async function POST(req) {
  try {
    const user = await getActiveSsoUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");

    if (!currentPassword || newPassword.length < 6) {
      return NextResponse.json(
        { error: "Password lama wajib diisi dan password baru minimal 6 karakter." },
        { status: 400 }
      );
    }

    const ipAddress = getClientIp(req);
    const windowStart = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000);

    const [{ count: failCount }] = await db
      .select({ count: sql`COUNT(*)::int` })
      .from(ssoLoginLog)
      .where(
        and(
          eq(ssoLoginLog.userId, user.id),
          eq(ssoLoginLog.status, "PWD_FAILED"),
          gte(ssoLoginLog.createdAt, windowStart)
        )
      );

    if (Number(failCount) >= MAX_PWD_FAILURES) {
      return NextResponse.json(
        { error: `Terlalu banyak percobaan sandi salah. Coba lagi dalam ${WINDOW_MINUTES} menit.` },
        { status: 429, headers: { "Retry-After": String(WINDOW_MINUTES * 60) } }
      );
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      await db.insert(ssoLoginLog).values({
        userId: user.id,
        email: user.email,
        status: "PWD_FAILED",
        ipAddress,
      });
      return NextResponse.json({ error: "Password lama tidak sesuai." }, { status: 400 });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    const [updated] = await db
      .update(ssoUser)
      .set({
        passwordHash: newHash,
        tokenVersion: sql`${ssoUser.tokenVersion} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(ssoUser.id, user.id))
      .returning();

    await syncPortalPassword({
      ssoUserId: user.id,
      email: user.email,
      passwordHash: newHash,
    });

    // Re-sign current session with the new tokenVersion so this browser stays signed in
    const freshToken = await signSsoSession(updated || user);
    const res = NextResponse.json({ success: true });
    res.cookies.set(SSO_SESSION_COOKIE, freshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch (error) {
    console.error("[change-password]", error);
    return NextResponse.json({ error: "Gagal memperbarui password." }, { status: 500 });
  }
}
