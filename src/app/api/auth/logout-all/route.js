import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoUser } from "@/db/schema";
import { getActiveSsoUser } from "@/lib/session";
import { SSO_SESSION_COOKIE, getIssuerUrl } from "@/lib/ssoCrypto";

export const dynamic = "force-dynamic";

function isSameOrigin(req) {
  const url = new URL(req.url);
  const expectedOrigins = new Set([url.origin, getIssuerUrl(req)]);

  const origin = req.headers.get("origin");
  if (origin) return expectedOrigins.has(origin);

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

  const user = await getActiveSsoUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await db
    .update(ssoUser)
    .set({
      tokenVersion: sql`${ssoUser.tokenVersion} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(ssoUser.id, user.id));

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
