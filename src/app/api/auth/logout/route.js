import { NextResponse } from "next/server";
import { SSO_SESSION_COOKIE, getIssuerUrl } from "@/lib/ssoCrypto";

export const dynamic = "force-dynamic";

function isSameOrigin(req) {
  const url = new URL(req.url);
  const expectedOrigins = new Set([url.origin, getIssuerUrl(req)]);

  const origin = req.headers.get("origin");
  if (origin) {
    return expectedOrigins.has(origin);
  }

  const referer = req.headers.get("referer");
  if (referer) {
    try {
      return expectedOrigins.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  return true;
}

export async function POST(req) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const res = NextResponse.json({ success: true });
  res.cookies.set(SSO_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}

// Reject GET logout to prevent cross-site Logout CSRF via <img>/<link>
export async function GET() {
  return NextResponse.json(
    { error: "Method not allowed. Use POST /api/auth/logout." },
    { status: 405, headers: { Allow: "POST" } }
  );
}
