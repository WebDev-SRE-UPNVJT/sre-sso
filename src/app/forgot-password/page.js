"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";

const OTP_LENGTH = 6;
const DEFAULT_COOLDOWN = 60;

export default function ForgotPasswordPage() {
  const [step, setStep] = useState("email"); // 'email' | 'otp' | 'reset' | 'done'
  const [email, setEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState(Array(OTP_LENGTH).fill(""));
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const otpRefs = useRef([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    if (step === "otp") {
      setTimeout(() => otpRefs.current[0]?.focus(), 60);
    }
  }, [step]);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (data.retryAfter) {
          setCooldown(data.retryAfter);
        }
        setError(data.error || "Gagal mengirim kode OTP.");
        setIsLoading(false);
        return;
      }

      setOtpDigits(Array(OTP_LENGTH).fill(""));
      setCooldown(data.cooldownSeconds || DEFAULT_COOLDOWN);
      setNotice(data.message || "Kode OTP 6 digit telah dikirim ke email Anda.");
      setStep("otp");
    } catch {
      setError("Gagal terhubung ke server. Periksa koneksi Anda lalu coba lagi.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || isResending) return;
    setError("");
    setNotice("");
    setIsResending(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (data.retryAfter) {
          setCooldown(data.retryAfter);
        }
        setError(data.error || "Gagal mengirim ulang kode OTP.");
        return;
      }

      setOtpDigits(Array(OTP_LENGTH).fill(""));
      setCooldown(data.cooldownSeconds || DEFAULT_COOLDOWN);
      setNotice("Kode OTP baru telah dikirim ke email Anda.");
      otpRefs.current[0]?.focus();
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setIsResending(false);
    }
  };

  const handleOtpChange = (index, value) => {
    const cleaned = value.replace(/\D/g, "");
    setError("");

    if (!cleaned) {
      const next = [...otpDigits];
      next[index] = "";
      setOtpDigits(next);
      return;
    }

    // Handle multi-digit typing / paste fallback
    if (cleaned.length > 1) {
      const next = [...otpDigits];
      for (let i = 0; i < OTP_LENGTH; i++) {
        if (index + i < OTP_LENGTH && cleaned[i]) {
          next[index + i] = cleaned[i];
        }
      }
      setOtpDigits(next);
      const focusIdx = Math.min(index + cleaned.length, OTP_LENGTH - 1);
      otpRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = cleaned;
    setOtpDigits(next);

    if (index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    const next = Array(OTP_LENGTH).fill("");
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setOtpDigits(next);
    setError("");
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    otpRefs.current[focusIdx]?.focus();
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const otpCode = otpDigits.join("");
    if (otpCode.length !== OTP_LENGTH) {
      setError("Masukkan lengkap 6 digit kode OTP.");
      return;
    }

    setError("");
    setNotice("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otpCode,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.resetToken) {
        setError(data.error || "Kode OTP tidak valid.");
        setIsLoading(false);
        return;
      }

      setResetToken(data.resetToken);
      setStep("reset");
    } catch {
      setError("Gagal terhubung ke server. Periksa koneksi Anda lalu coba lagi.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");

    if (newPassword.length < 6) {
      setError("Kata sandi baru minimal 6 karakter.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          resetToken,
          newPassword,
          confirmPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error || "Gagal menyimpan kata sandi baru.");
        setIsLoading(false);
        return;
      }

      setStep("done");
    } catch {
      setError("Gagal terhubung ke server. Periksa koneksi Anda lalu coba lagi.");
    } finally {
      setIsLoading(false);
    }
  };

  const stepIndex = step === "email" ? 1 : step === "otp" ? 2 : 3;

  return (
    <main className="sso-login-scope h-[100dvh] w-full bg-white text-[#082419] overflow-x-hidden overflow-y-auto md:overflow-hidden grid grid-rows-[auto_1fr] md:grid-rows-1 md:grid-cols-[minmax(330px,45%)_1fr] lg:grid-cols-[minmax(400px,42%)_1fr]">
      {/* Mobile-only compact curved header banner with white SRE logo */}
      <div className="relative md:hidden h-[clamp(132px,21dvh,190px)] w-full rounded-b-[28px] overflow-hidden bg-[#031610] shrink-0">
        <Image
          src="/images/sre-energy-wave.jpg"
          alt="Visual gelombang turbin dan energi baru terbarukan hijau abstrak"
          fill
          priority
          sizes="(max-width: 767px) 100vw, 1px"
          className="sso-wave-settle object-cover object-center"
        />
        <div className="sso-art-scrim absolute inset-0" aria-hidden="true" />
        <div className="relative z-10 h-full w-full flex flex-col items-center justify-center px-6">
          <Image
            src="/images/sre-logo-white.webp"
            alt="SRE UPN Veteran Jawa Timur"
            width={1101}
            height={204}
            priority
            className="w-[min(68vw,250px)] h-auto select-none drop-shadow-[0_6px_18px_rgba(2,22,16,0.65)]"
          />
          <span className="mt-2 text-[11px] font-medium tracking-[0.18em] text-[#d1fae5] uppercase">
            Reset Kata Sandi
          </span>
        </div>
      </div>

      {/* Left column: 3-step forgot password + 6-digit OTP + reset flow */}
      <section className="sso-panel-enter flex flex-col justify-between bg-white px-6 py-5 sm:px-9 sm:py-6 md:px-9 md:py-7 lg:px-14 lg:py-9 min-h-0">
        {/* Tablet & Desktop top-left logo */}
        <header className="hidden md:flex items-center shrink-0">
          <Link href="/login" aria-label="Kembali ke halaman masuk">
            <Image
              src="/images/sre-logo-white.webp"
              alt="SRE UPN Veteran Jawa Timur"
              width={1101}
              height={204}
              priority
              className="sso-logo-dark w-[clamp(150px,15vw,196px)] h-auto select-none"
            />
          </Link>
        </header>

        <div className="w-full max-w-[380px] mx-auto my-auto py-2">
          {/* Compact 3-segment step indicator */}
          {step !== "done" && (
            <div className="flex items-center gap-1.5 mb-5" aria-label={`Langkah ${stepIndex} dari 3`}>
              {[1, 2, 3].map((n) => (
                <span
                  key={n}
                  className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                    n <= stepIndex ? "bg-[#047857]" : "bg-[#dce7e1]"
                  }`}
                />
              ))}
            </div>
          )}

          {/* STEP 1: Enter email to send 6-digit OTP */}
          {step === "email" && (
            <>
              <div className="mb-6">
                <h1 className="font-display text-[26px] sm:text-[30px] lg:text-[32px] font-bold tracking-tight leading-[1.15] text-[#06241a]">
                  Lupa Kata Sandi
                </h1>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#435e53]">
                  Masukkan email akun SRE Anda untuk menerima kode OTP 6 digit.
                </p>
              </div>

              <form onSubmit={handleRequestOtp} className="space-y-5">
                <div>
                  <label
                    htmlFor="reset-email"
                    className="block text-[12px] font-semibold text-[#183328]"
                  >
                    Email Terdaftar
                  </label>
                  <input
                    id="reset-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@student.upnjatim.ac.id"
                    className="w-full h-10 bg-transparent border-0 border-b border-[#cbd9d2] hover:border-[#7ca392] text-[14px] text-[#06241a] placeholder:text-[#5c7469] caret-[#047857] transition-colors focus:outline-none focus:border-[#047857]"
                  />
                </div>

                {error && (
                  <div
                    role="alert"
                    className="px-3.5 py-2.5 rounded-[10px] bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] text-[12px] font-medium flex items-start gap-2"
                  >
                    <AlertTriangle aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="sso-submit-btn w-full h-11 rounded-[10px] text-white font-semibold text-[14px] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2"
                >
                  {isLoading ? (
                    <>
                      <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
                      <span>Mengirim OTP...</span>
                    </>
                  ) : (
                    <span>Kirim Kode OTP</span>
                  )}
                </button>
              </form>
            </>
          )}

          {/* STEP 2: Verify 6-digit OTP */}
          {step === "otp" && (
            <>
              <div className="mb-5">
                <h1 className="font-display text-[26px] sm:text-[30px] lg:text-[32px] font-bold tracking-tight leading-[1.15] text-[#06241a]">
                  Verifikasi OTP
                </h1>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#435e53]">
                  Masukkan 6 digit kode yang dikirim ke{" "}
                  <strong className="font-semibold text-[#06241a] break-all">{email}</strong>.
                </p>
              </div>

              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <label className="sr-only" htmlFor="otp-digit-0">
                    Kode OTP 6 digit
                  </label>
                  <div
                    className="grid grid-cols-6 gap-2 sm:gap-2.5"
                    onPaste={handleOtpPaste}
                  >
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpRefs.current[idx] = el;
                        }}
                        id={`otp-digit-${idx}`}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        autoComplete={idx === 0 ? "one-time-code" : "off"}
                        maxLength={1}
                        aria-label={`Digit OTP ke-${idx + 1}`}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        className="w-full h-12 sm:h-[54px] text-center font-display text-[22px] sm:text-[24px] font-bold tabular-nums text-[#06241a] bg-transparent border border-[#cbd9d2] hover:border-[#7ca392] rounded-[12px] caret-[#047857] transition-colors focus:outline-none focus:border-[#047857] focus:ring-2 focus:ring-[#047857]/20"
                      />
                    ))}
                  </div>
                </div>

                {notice && !error && (
                  <p className="text-[12px] leading-snug text-[#065f46] bg-[#ecfdf5] border border-[#a7f3d0] rounded-[10px] px-3.5 py-2">
                    {notice}
                  </p>
                )}

                {error && (
                  <div
                    role="alert"
                    className="px-3.5 py-2.5 rounded-[10px] bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] text-[12px] font-medium flex items-start gap-2"
                  >
                    <AlertTriangle aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 text-[12.5px]">
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setNotice("");
                      setStep("email");
                    }}
                    className="text-[#435e53] hover:text-[#06241a] underline underline-offset-4 cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
                  >
                    Ubah email
                  </button>

                  {cooldown > 0 ? (
                    <span className="text-[#5c7469] tabular-nums">
                      Kirim ulang dalam {cooldown}d
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={isResending}
                      className="font-semibold text-[#065f46] hover:text-[#047857] underline underline-offset-4 cursor-pointer disabled:opacity-50 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
                    >
                      {isResending ? "Mengirim..." : "Kirim ulang OTP"}
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading || otpDigits.join("").length !== OTP_LENGTH}
                  className="sso-submit-btn w-full h-11 rounded-[10px] text-white font-semibold text-[14px] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2"
                >
                  {isLoading ? (
                    <>
                      <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
                      <span>Memverifikasi...</span>
                    </>
                  ) : (
                    <span>Verifikasi OTP</span>
                  )}
                </button>
              </form>
            </>
          )}

          {/* STEP 3: Create new password */}
          {step === "reset" && (
            <>
              <div className="mb-6">
                <h1 className="font-display text-[26px] sm:text-[30px] lg:text-[32px] font-bold tracking-tight leading-[1.15] text-[#06241a]">
                  Kata Sandi Baru
                </h1>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#435e53]">
                  OTP terverifikasi. Buat kata sandi baru minimal 6 karakter.
                </p>
              </div>

              <form onSubmit={handleResetPassword} className="space-y-4 sm:space-y-5">
                <div>
                  <label
                    htmlFor="new-password"
                    className="block text-[12px] font-semibold text-[#183328]"
                  >
                    Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      id="new-password"
                      name="newPassword"
                      type={showNewPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full h-10 pr-10 bg-transparent border-0 border-b border-[#cbd9d2] hover:border-[#7ca392] text-[14px] text-[#06241a] placeholder:text-[#5c7469] caret-[#047857] transition-colors focus:outline-none focus:border-[#047857]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      aria-label={showNewPassword ? "Sembunyikan kata sandi baru" : "Tampilkan kata sandi baru"}
                      aria-pressed={showNewPassword}
                      className="absolute right-0 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center text-[#4a665a] hover:text-[#065f46] hover:bg-[#ecfdf5] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
                    >
                      {showNewPassword ? (
                        <EyeOff aria-hidden="true" className="w-[17px] h-[17px]" />
                      ) : (
                        <Eye aria-hidden="true" className="w-[17px] h-[17px]" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="confirm-password"
                    className="block text-[12px] font-semibold text-[#183328]"
                  >
                    Konfirmasi Kata Sandi
                  </label>
                  <div className="relative">
                    <input
                      id="confirm-password"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi kata sandi baru"
                      className="w-full h-10 pr-10 bg-transparent border-0 border-b border-[#cbd9d2] hover:border-[#7ca392] text-[14px] text-[#06241a] placeholder:text-[#5c7469] caret-[#047857] transition-colors focus:outline-none focus:border-[#047857]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={showConfirmPassword ? "Sembunyikan konfirmasi kata sandi" : "Tampilkan konfirmasi kata sandi"}
                      aria-pressed={showConfirmPassword}
                      className="absolute right-0 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center text-[#4a665a] hover:text-[#065f46] hover:bg-[#ecfdf5] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
                    >
                      {showConfirmPassword ? (
                        <EyeOff aria-hidden="true" className="w-[17px] h-[17px]" />
                      ) : (
                        <Eye aria-hidden="true" className="w-[17px] h-[17px]" />
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="px-3.5 py-2.5 rounded-[10px] bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] text-[12px] font-medium flex items-start gap-2"
                  >
                    <AlertTriangle aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="sso-submit-btn w-full h-11 rounded-[10px] text-white font-semibold text-[14px] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2"
                >
                  {isLoading ? (
                    <>
                      <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <span>Simpan Kata Sandi</span>
                  )}
                </button>
              </form>
            </>
          )}

          {/* STEP 4: Done */}
          {step === "done" && (
            <div className="text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#ecfdf5] border border-[#a7f3d0] flex items-center justify-center">
                <CheckCircle2 aria-hidden="true" className="w-7 h-7 text-[#047857]" />
              </div>
              <div>
                <h1 className="font-display text-[26px] sm:text-[30px] font-bold tracking-tight leading-[1.15] text-[#06241a]">
                  Kata Sandi Diperbarui
                </h1>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#435e53]">
                  Kata sandi akun SSO Anda telah berhasil diganti. Silakan masuk kembali.
                </p>
              </div>
              <Link
                href="/login"
                className="sso-submit-btn w-full h-11 rounded-[10px] text-white font-semibold text-[14px] inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2"
              >
                Kembali ke Masuk
              </Link>
            </div>
          )}

          {/* Back to login link */}
          {step !== "done" && (
            <div className="mt-6 text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#435e53] hover:text-[#065f46] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
              >
                <ArrowLeft aria-hidden="true" className="w-4 h-4" />
                <span>Kembali ke halaman masuk</span>
              </Link>
            </div>
          )}
        </div>

        {/* Spacer for balanced vertical alignment */}
        <div className="hidden md:block shrink-0 h-2" aria-hidden="true" />
      </section>

      {/* Right column: full-height rounded kinetic energy visual + white logo */}
      <aside className="relative hidden md:block h-full w-full rounded-l-[32px] lg:rounded-l-[40px] overflow-hidden bg-[#031610]">
        <Image
          src="/images/sre-energy-wave.jpg"
          alt="Ilustrasi abstrak bilah turbin dan gelombang energi baru terbarukan bernuansa hijau"
          fill
          priority
          sizes="(min-width: 1024px) 58vw, (min-width: 768px) 55vw, 0vw"
          className="sso-wave-settle object-cover object-center"
        />
        <div className="sso-art-scrim absolute inset-0" aria-hidden="true" />
        <div className="relative z-10 h-full w-full flex flex-col items-center justify-center px-8 lg:px-14">
          <Image
            src="/images/sre-logo-white.webp"
            alt="SRE UPN Veteran Jawa Timur"
            width={1101}
            height={204}
            priority
            className="w-[clamp(220px,64%,430px)] h-auto select-none drop-shadow-[0_12px_30px_rgba(2,22,16,0.65)]"
          />
          <span className="mt-4 text-[12px] lg:text-[13px] font-medium tracking-[0.24em] text-[#d1fae5] uppercase drop-shadow-[0_4px_12px_rgba(2,22,16,0.75)]">
            Single Sign-On Portal
          </span>
        </div>
      </aside>
    </main>
  );
}
