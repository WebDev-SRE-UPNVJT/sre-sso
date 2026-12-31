import { NextResponse } from "next/server";
import { jwtVerify, importJWK } from "jose";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoUser } from "@/db/schema";
import { getIssuerUrl, getRsaKeys } from "@/lib/ssoCrypto";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const auth = req.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) {
    return NextResponse.json({ error: "invalid_token" }, { status: 401 });
  }

  const token = auth.slice(7).trim();
  try {
    const { publicJwk } = await getRsaKeys();
    const verifyKey = await importJWK(publicJwk, "RS256");
    const issuer = getIssuerUrl(req);
    const { payload } = await jwtVerify(token, verifyKey, { issuer });

    if (!payload?.sub) {
      return NextResponse.json({ error: "invalid_token" }, { status: 401 });
    }

    const user = await db.query.ssoUser.findFirst({
      where: eq(ssoUser.id, String(payload.sub)),
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ error: "invalid_token" }, { status: 401 });
    }

    return NextResponse.json({
      sub: user.id,
      email: user.email,
      email_verified: true,
      name: user.name,
      npm: user.npm,
      accountType: user.accountType,
    });
  } catch {
    return NextResponse.json({ error: "invalid_token" }, { status: 401 });
  }
}
