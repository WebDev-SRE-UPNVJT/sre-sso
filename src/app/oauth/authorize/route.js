import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoAuthCode, ssoClient } from "@/db/schema";
import { getActiveSsoUser } from "@/lib/session";
import {
  generateRandomToken,
  getIssuerUrl,
  sha256Hex,
} from "@/lib/ssoCrypto";
import { canAccessClient, normalizeRole, parseJsonArray } from "@/lib/roles";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const url = new URL(req.url);
  const issuer = getIssuerUrl(req);
  const clientId = url.searchParams.get("client_id") || "";
  const redirectUri = url.searchParams.get("redirect_uri") || "";
  const responseType = url.searchParams.get("response_type") || "code";
  const scope = url.searchParams.get("scope") || "openid email profile";
  const state = url.searchParams.get("state") || "";
  const nonce = url.searchParams.get("nonce") || null;
  const codeChallenge = url.searchParams.get("code_challenge") || "";
  const codeChallengeMethod = url.searchParams.get("code_challenge_method") || "";

  if (responseType !== "code") {
    return NextResponse.json({ error: "unsupported_response_type" }, { status: 400 });
  }

  if (!codeChallenge || codeChallengeMethod !== "S256") {
    return NextResponse.json(
      {
        error: "invalid_request",
        error_description: "PKCE with S256 is required.",
      },
      { status: 400 }
    );
  }

  const client = await db.query.ssoClient.findFirst({
    where: eq(ssoClient.clientId, clientId),
  });

  if (!client || !client.isActive) {
    return NextResponse.json({ error: "invalid_client" }, { status: 400 });
  }

  const allowedUris = parseJsonArray(client.redirectUris, []);
  if (!redirectUri || !allowedUris.includes(redirectUri)) {
    return NextResponse.json({ error: "invalid_redirect_uri" }, { status: 400 });
  }

  const user = await getActiveSsoUser();
  if (!user) {
    const nextPath = `${url.pathname}${url.search}`;
    const loginUrl = new URL(`${issuer}/login`);
    loginUrl.searchParams.set("next", nextPath);
    return NextResponse.redirect(loginUrl);
  }

  if (!canAccessClient(user, client)) {
    const deniedUrl = new URL(`${issuer}/unauthorized`);
    deniedUrl.searchParams.set("app", client.name);
    deniedUrl.searchParams.set("role", normalizeRole(user.accountType));
    return NextResponse.redirect(deniedUrl);
  }

  const rawCode = generateRandomToken(32);
  const codeHash = sha256Hex(rawCode);
  const expiresAt = new Date(Date.now() + 2 * 60 * 1000); // 2 minutes

  await db.insert(ssoAuthCode).values({
    codeHash,
    userId: user.id,
    clientId: client.clientId,
    redirectUri,
    scope,
    nonce,
    codeChallenge,
    codeChallengeMethod: "S256",
    expiresAt,
  });

  const target = new URL(redirectUri);
  target.searchParams.set("code", rawCode);
  if (state) target.searchParams.set("state", state);

  return NextResponse.redirect(target);
}
