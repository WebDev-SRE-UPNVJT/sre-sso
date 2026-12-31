"use client";

import React, { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, Eye, EyeOff, Loader2 } from "lucide-react";

function LoginContent() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal masuk. Periksa email dan kata sandi Anda.");
        setIsLoading(false);
        return;
      }

      const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
      window.location.replace(safeNext);
    } catch {
      setError("Gagal terhubung ke server. Periksa koneksi Anda lalu coba lagi.");
      setIsLoading(false);
    }
  };

  return (
    <main className="sso-login-scope h-[100dvh] w-full bg-white text-[#082419] overflow-x-hidden overflow-y-auto md:overflow-hidden grid grid-rows-[auto_1fr] md:grid-rows-1 md:grid-cols-[minmax(330px,45%)_1fr] lg:grid-cols-[minmax(400px,42%)_1fr]">
      {/* Mobile-only compact curved header banner with white SRE logo */}
      <div className="relative md:hidden h-[clamp(142px,23dvh,206px)] w-full rounded-b-[28px] overflow-hidden bg-[#031610] shrink-0">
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
          <span className="mt-2.5 text-[11px] font-medium tracking-[0.18em] text-[#d1fae5] uppercase">
            Single Sign-On
          </span>
        </div>
      </div>

      {/* Left column (bottom section on mobile): clean minimalist login form */}
      <section className="sso-panel-enter flex flex-col justify-between bg-white px-6 py-5 sm:px-9 sm:py-6 md:px-9 md:py-7 lg:px-14 lg:py-9 min-h-0">
        {/* Tablet & Desktop top-left logo */}
        <header className="hidden md:flex items-center shrink-0">
          <Image
            src="/images/sre-logo-white.webp"
            alt="SRE UPN Veteran Jawa Timur"
            width={1101}
            height={204}
            priority
            className="sso-logo-dark w-[clamp(150px,15vw,196px)] h-auto select-none"
          />
        </header>

        {/* Centered form container */}
        <div className="w-full max-w-[360px] mx-auto my-auto py-2 sm:py-3">
          <div className="mb-6 sm:mb-7">
            <h1 className="font-display text-[26px] sm:text-[30px] lg:text-[32px] font-bold tracking-tight leading-[1.15] text-[#06241a]">
              Selamat Datang
            </h1>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#435e53]">
              Masuk dengan akun terpusat untuk mengakses layanan digital SRE.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            <div>
              <label
                htmlFor="sso-email"
                className="block text-[12px] font-semibold text-[#183328]"
              >
                Email
              </label>
              <input
                id="sso-email"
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

            <div>
              <label
                htmlFor="sso-password"
                className="block text-[12px] font-semibold text-[#183328]"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="sso-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full h-10 pr-10 bg-transparent border-0 border-b border-[#cbd9d2] hover:border-[#7ca392] text-[14px] text-[#06241a] placeholder:text-[#5c7469] caret-[#047857] transition-colors focus:outline-none focus:border-[#047857]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  aria-pressed={showPassword}
                  className="absolute right-0 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center text-[#4a665a] hover:text-[#065f46] hover:bg-[#ecfdf5] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden="true" className="w-[17px] h-[17px]" />
                  ) : (
                    <Eye aria-hidden="true" className="w-[17px] h-[17px]" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-0.5 text-[12.5px]">
              <Link
                href="/forgot-password"
                className="font-semibold text-[#065f46] hover:text-[#047857] underline underline-offset-4 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2"
              >
                Lupa kata sandi?
              </Link>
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
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <span>Masuk</span>
              )}
            </button>
          </form>
        </div>

        {/* Quiet bottom line */}
      </section>

      {/* Right column (Tablet & Desktop): full-height rounded kinetic energy visual + white logo */}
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

export default function SsoLoginPage() {
  return (
    <Suspense fallback={<div className="h-[100dvh] w-full bg-white" />}>
      <LoginContent />
    </Suspense>
  );
}
