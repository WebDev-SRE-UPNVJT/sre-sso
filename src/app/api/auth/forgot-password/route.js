import { NextResponse } from "next/server";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoPasswordResetOtp, ssoUser } from "@/db/schema";
import { generateNumericOtp, hashOtp } from "@/lib/ssoCrypto";
import { buildOtpEmail, sendEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

const OTP_EXPIRY_MINUTES = 10;
const RESEND_COOLDOWN_SECONDS = 60;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || "").trim().toLowerCase();

    if (!email || !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: "Masukkan alamat email yang valid." },
        { status: 400 }
      );
    }

    const foundUser = await db.query.ssoUser.findFirst({
      where: sql`LOWER(${ssoUser.email}) = ${email}`,
    });

    const genericResponse = {
      success: true,
      message: "Jika email terdaftar dan aktif, kode OTP 6 digit telah dikirim.",
      expiresInMinutes: OTP_EXPIRY_MINUTES,
      cooldownSeconds: RESEND_COOLDOWN_SECONDS,
    };

    // Prevent account enumeration
    if (!foundUser || !foundUser.isActive) {
      return NextResponse.json(genericResponse);
    }

    // Enforce resend cooldown
    const latest = await db.query.ssoPasswordResetOtp.findFirst({
      where: eq(ssoPasswordResetOtp.userId, foundUser.id),
      orderBy: [desc(ssoPasswordResetOtp.createdAt)],
    });

    if (latest) {
      const elapsedSeconds = Math.floor((Date.now() - latest.createdAt.getTime()) / 1000);
      if (elapsedSeconds < RESEND_COOLDOWN_SECONDS) {
        const retryAfter = RESEND_COOLDOWN_SECONDS - elapsedSeconds;
        return NextResponse.json(
          {
            error: `Tunggu ${retryAfter} detik sebelum meminta kode OTP baru.`,
            retryAfter,
          },
          { status: 429 }
        );
      }
    }

    // Invalidate previous unused OTPs for this user
    await db
      .update(ssoPasswordResetOtp)
      .set({ usedAt: new Date() })
      .where(
        and(
          eq(ssoPasswordResetOtp.userId, foundUser.id),
          isNull(ssoPasswordResetOtp.usedAt)
        )
      );

    const otp = generateNumericOtp(6);
    const otpHash = hashOtp(foundUser.email, otp);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    const [inserted] = await db
      .insert(ssoPasswordResetOtp)
      .values({
        userId: foundUser.id,
        email: foundUser.email.toLowerCase(),
        otpHash,
        attempts: 0,
        expiresAt,
      })
      .returning({ id: ssoPasswordResetOtp.id });

    const { html, text } = buildOtpEmail({
      name: foundUser.name,
      otp,
      expiryMinutes: OTP_EXPIRY_MINUTES,
    });

    try {
      await sendEmail({
        to: foundUser.email,
        subject: `Kode OTP Reset Kata Sandi: ${otp}`,
        html,
        text,
      });
    } catch (emailError) {
      if (
        emailError?.message === "EMAIL_NOT_CONFIGURED" &&
        process.env.NODE_ENV !== "production"
      ) {
        console.info(
          `[sre-sso][DEV OTP] Email belum dikonfigurasi. OTP untuk ${foundUser.email}: ${otp} (berlaku ${OTP_EXPIRY_MINUTES} menit)`
        );
        return NextResponse.json(genericResponse);
      }

      // Clean up unusable OTP record when email delivery actually fails
      if (inserted?.id) {
        await db
          .delete(ssoPasswordResetOtp)
          .where(eq(ssoPasswordResetOtp.id, inserted.id))
          .catch(() => {});
      }

      console.error("[api/auth/forgot-password] email delivery failed:", emailError);
      return NextResponse.json(
        {
          error:
            emailError?.message === "EMAIL_NOT_CONFIGURED"
              ? "Layanan email OTP belum dikonfigurasi. Hubungi admin SRE."
              : "Gagal mengirim email OTP. Silakan coba beberapa saat lagi.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(genericResponse);
  } catch (error) {
    console.error("[api/auth/forgot-password]", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}
