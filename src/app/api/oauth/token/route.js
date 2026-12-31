import { NextResponse } from "next/server";
import crypto from "crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoAuthCode, ssoClient, ssoUser } from "@/db/schema";
import {
  getIssuerUrl,
  sha256Hex,
  signOidcTokens,
  verifyPkceS256,
} from "@/lib/ssoCrypto";

export const dynamic = "force-dynamic";

function timingSafeEqualStr(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(req) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let params;
    if (contentType.includes("application/json")) {
      const json = await req.json();
      params = new URLSearchParams(
        Object.entries(json).map(([k, v]) => [k, String(v ?? "")])
      );
    } else {
      const text = await req.text();
      params = new URLSearchParams(text);
    }

    const grantType = params.get("grant_type");
    const code = params.get("code");
    const redirectUri = params.get("redirect_uri");
    const codeVerifier = params.get("code_verifier");

    let clientId = params.get("client_id") || "";
    let clientSecret = params.get("client_secret") || "";

    const authHeader = req.headers.get("authorization") || "";
    if (authHeader.startsWith("Basic ")) {
      const decoded = Buffer.from(authHeader.slice(6), "base64").toString("utf8");
      const sepIdx = decoded.indexOf(":");
      if (sepIdx !== -1) {
        clientId = decodeURIComponent(decoded.slice(0, sepIdx));
        clientSecret = decodeURIComponent(decoded.slice(sepIdx + 1));
      }
    }

    if (grantType !== "authorization_code") {
      return NextResponse.json({ error: "unsupported_grant_type" }, { status: 400 });
    }

    if (!code || !clientId || !clientSecret) {
      return NextResponse.json({ error: "invalid_request" }, { status: 400 });
    }

    const client = await db.query.ssoClient.findFirst({
      where: eq(ssoClient.clientId, clientId),
    });

    if (!client || !client.isActive) {
      return NextResponse.json({ error: "invalid_client" }, { status: 401 });
    }

    const secretHash = sha256Hex(clientSecret);
    if (!timingSafeEqualStr(secretHash, client.clientSecretHash)) {
      return NextResponse.json({ error: "invalid_client" }, { status: 401 });
    }

    const codeHash = sha256Hex(code);
    const authCodeRecord = await db.query.ssoAuthCode.findFirst({
      where: and(
        eq(ssoAuthCode.codeHash, codeHash),
        eq(ssoAuthCode.clientId, clientId),
        isNull(ssoAuthCode.usedAt)
      ),
    });

    if (!authCodeRecord) {
      return NextResponse.json({ error: "invalid_grant" }, { status: 400 });
    }

    if (new Date(authCodeRecord.expiresAt).getTime() < Date.now()) {
      return NextResponse.json({ error: "invalid_grant", error_description: "Code expired" }, { status: 400 });
    }

    if (redirectUri && authCodeRecord.redirectUri !== redirectUri) {
      return NextResponse.json({ error: "invalid_grant", error_description: "Redirect URI mismatch" }, { status: 400 });
    }

    if (authCodeRecord.codeChallenge) {
      if (authCodeRecord.codeChallengeMethod === "S256") {
        if (!verifyPkceS256(codeVerifier, authCodeRecord.codeChallenge)) {
          return NextResponse.json({ error: "invalid_grant", error_description: "Invalid PKCE verifier" }, { status: 400 });
        }
      } else if (codeVerifier !== authCodeRecord.codeChallenge) {
        return NextResponse.json({ error: "invalid_grant" }, { status: 400 });
      }
    }

    const [claimed] = await db
      .update(ssoAuthCode)
      .set({ usedAt: new Date() })
      .where(and(eq(ssoAuthCode.id, authCodeRecord.id), isNull(ssoAuthCode.usedAt)))
      .returning();

    if (!claimed) {
      return NextResponse.json({ error: "invalid_grant" }, { status: 400 });
    }

    const user = await db.query.ssoUser.findFirst({
      where: eq(ssoUser.id, authCodeRecord.userId),
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ error: "invalid_grant" }, { status: 400 });
    }

    const issuer = getIssuerUrl(req);
    const { idToken, accessToken } = await signOidcTokens({
      user,
      clientId: client.clientId,
      scope: authCodeRecord.scope,
      nonce: authCodeRecord.nonce,
      issuer,
    });

    return NextResponse.json({
      access_token: accessToken,
      id_token: idToken,
      token_type: "Bearer",
      expires_in: 3600,
    });
  } catch (error) {
    console.error("[oauth/token]", error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
