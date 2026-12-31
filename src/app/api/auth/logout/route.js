import { NextResponse } from "next/server";
import { SSO_SESSION_COOKIE } from "@/lib/ssoCrypto";

export const dynamic = "force-dynamic";

async function clearCookieResponse(req) {
  const url = new URL(req.url);
  const next = url.searchParams.get("next");
  const isPost = req.method === "POST";

  const res =
    !isPost && next && next.startsWith("/") && !next.startsWith("//")
      ? NextResponse.redirect(new URL(next, url.origin))
      : isPost
      ? NextResponse.json({ success: true })
      : NextResponse.redirect(new URL("/login", url.origin));

  res.cookies.set(SSO_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}

export async function POST(req) {
  return clearCookieResponse(req);
}

export async function GET(req) {
  return clearCookieResponse(req);
}
