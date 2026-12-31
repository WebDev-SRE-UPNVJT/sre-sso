import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoPasswordResetOtp, ssoUser } from "@/db/schema";
import { hashResetToken, timingSafeEqualHex } from "@/lib/ssoCrypto";
import { syncPortalPassword } from "@/lib/portalSync";

export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || "").trim().toLowerCase();
    const resetToken = String(body.resetToken || "").trim();
    const newPassword = String(body.newPassword || "");
    const confirmPassword =
      body.confirmPassword === undefined ? newPassword : String(body.confirmPassword || "");

    if (!email || !resetToken) {
      return NextResponse.json(
        { error: "Sesi verifikasi OTP tidak valid. Silakan ulangi proses." },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: "Kata sandi baru minimal 6 karakter." },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: "Konfirmasi kata sandi tidak cocok." },
        { status: 400 }
      );
    }

    const record = await db.query.ssoPasswordResetOtp.findFirst({
      where: and(
        sql`LOWER(${ssoPasswordResetOtp.email}) = ${email}`,
        isNotNull(ssoPasswordResetOtp.verifiedAt),
        isNull(ssoPasswordResetOtp.usedAt)
      ),
      orderBy: [desc(ssoPasswordResetOtp.verifiedAt)],
    });

    if (
      !record ||
      !record.resetTokenHash ||
      !record.resetTokenExpiresAt ||
      record.resetTokenExpiresAt.getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { error: "Sesi reset kata sandi sudah kedaluwarsa. Silakan minta OTP baru." },
        { status: 400 }
      );
    }

    const expectedHash = hashResetToken(email, resetToken);
    if (!timingSafeEqualHex(record.resetTokenHash, expectedHash)) {
      return NextResponse.json(
        { error: "Token reset kata sandi tidak valid." },
        { status: 400 }
      );
    }

    const user = await db.query.ssoUser.findFirst({
      where: eq(ssoUser.id, record.userId),
    });

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: "Akun tidak ditemukan atau sedang dinonaktifkan." },
        { status: 404 }
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    const now = new Date();

    await db
      .update(ssoUser)
      .set({
        passwordHash,
        tokenVersion: sql`${ssoUser.tokenVersion} + 1`,
        updatedAt: now,
      })
      .where(eq(ssoUser.id, user.id));

    await syncPortalPassword({
      ssoUserId: user.id,
      email: user.email,
      passwordHash,
    });

    // Mark all pending OTPs for this user as used
    await db
      .update(ssoPasswordResetOtp)
      .set({ usedAt: now })
      .where(
        and(
          eq(ssoPasswordResetOtp.userId, user.id),
          isNull(ssoPasswordResetOtp.usedAt)
        )
      );

    return NextResponse.json({
      success: true,
      message: "Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru.",
    });
  } catch (error) {
    console.error("[api/auth/reset-password]", error);
    return NextResponse.json(
      { error: "Gagal memperbarui kata sandi." },
      { status: 500 }
    );
  }
}
