import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ShieldAlert } from "lucide-react";

export default async function UnauthorizedPage({ searchParams }) {
  const params = await searchParams;
  const appName = typeof params?.app === "string" && params.app ? params.app : "layanan ini";
  const role = typeof params?.role === "string" && params.role ? params.role : "";

  return (
    <main className="sso-login-scope min-h-[100dvh] w-full bg-white text-[#082419] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-[440px] space-y-6 text-center">
        <div className="flex justify-center">
          <Image
            src="/images/sre-logo-white.webp"
            alt="SRE UPN Veteran Jawa Timur"
            width={1101}
            height={204}
            priority
            className="sso-logo-dark h-7 w-auto select-none"
          />
        </div>

        <div className="p-7 rounded-[20px] bg-[#f8fbf9] border border-[#dce7e1] space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#fef2f2] border border-[#fecaca] flex items-center justify-center">
            <ShieldAlert aria-hidden="true" className="w-7 h-7 text-[#991b1b]" />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-[26px] font-bold tracking-tight text-[#06241a]">
              Akses Ditolak
            </h1>
            <p className="text-[14.5px] leading-relaxed text-[#435e53]">
              Akun Anda{role ? ` (role ${role})` : ""} tidak memiliki izin untuk membuka{" "}
              <strong className="text-[#06241a]">{appName}</strong>.
            </p>
          </div>

          <div className="pt-2">
            <Link
              href="/"
              className="sso-submit-btn w-full h-11 rounded-[10px] text-white font-semibold text-[14px] inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2"
            >
              <ArrowLeft aria-hidden="true" className="w-4 h-4" />
              <span>Kembali ke Dashboard SSO</span>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
