import { NextResponse } from "next/server";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoPasswordResetOtp } from "@/db/schema";
import {
  generateRandomToken,
  hashOtp,
  hashResetToken,
  timingSafeEqualHex,
} from "@/lib/ssoCrypto";

export const dynamic = "force-dynamic";

const MAX_ATTEMPTS = 5;
const RESET_TOKEN_EXPIRY_MINUTES = 10;

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || "").trim().toLowerCase();
    const otp = String(body.otp || "").replace(/\D/g, "");

    if (!email || otp.length !== 6) {
      return NextResponse.json(
        { error: "Email dan kode OTP 6 digit wajib diisi." },
        { status: 400 }
      );
    }

    const record = await db.query.ssoPasswordResetOtp.findFirst({
      where: and(
        sql`LOWER(${ssoPasswordResetOtp.email}) = ${email}`,
        isNull(ssoPasswordResetOtp.usedAt)
      ),
      orderBy: [desc(ssoPasswordResetOtp.createdAt)],
    });

    if (!record) {
      return NextResponse.json(
        { error: "Kode OTP tidak valid atau sudah digunakan." },
        { status: 400 }
      );
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      await db
        .update(ssoPasswordResetOtp)
        .set({ usedAt: new Date() })
        .where(eq(ssoPasswordResetOtp.id, record.id));

      return NextResponse.json(
        { error: "Kode OTP sudah kedaluwarsa. Silakan kirim ulang kode baru." },
        { status: 400 }
      );
    }

    if (record.attempts >= MAX_ATTEMPTS) {
      await db
        .update(ssoPasswordResetOtp)
        .set({ usedAt: new Date() })
        .where(eq(ssoPasswordResetOtp.id, record.id));

      return NextResponse.json(
        { error: "Terlalu banyak percobaan salah. Silakan minta kode OTP baru." },
        { status: 429 }
      );
    }

    const expectedHash = hashOtp(email, otp);
    const isMatch = timingSafeEqualHex(record.otpHash, expectedHash);

    if (!isMatch) {
      const nextAttempts = record.attempts + 1;
      const exhausted = nextAttempts >= MAX_ATTEMPTS;

      await db
        .update(ssoPasswordResetOtp)
        .set({
          attempts: nextAttempts,
          ...(exhausted ? { usedAt: new Date() } : {}),
        })
        .where(eq(ssoPasswordResetOtp.id, record.id));

      const remaining = MAX_ATTEMPTS - nextAttempts;
      return NextResponse.json(
        {
          error: exhausted
            ? "Terlalu banyak percobaan salah. Silakan minta kode OTP baru."
            : `Kode OTP salah. Sisa ${remaining} percobaan.`,
        },
        { status: exhausted ? 429 : 400 }
      );
    }

    const resetToken = generateRandomToken(32);
    const resetTokenHash = hashResetToken(email, resetToken);
    const resetTokenExpiresAt = new Date(
      Date.now() + RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000
    );

    await db
      .update(ssoPasswordResetOtp)
      .set({
        verifiedAt: new Date(),
        resetTokenHash,
        resetTokenExpiresAt,
      })
      .where(eq(ssoPasswordResetOtp.id, record.id));

    return NextResponse.json({
      success: true,
      resetToken,
      expiresInMinutes: RESET_TOKEN_EXPIRY_MINUTES,
    });
  } catch (error) {
    console.error("[api/auth/verify-otp]", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}
