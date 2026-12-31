import crypto from "crypto";
import {
  SignJWT,
  jwtVerify,
  importPKCS8,
  generateKeyPair,
  exportJWK,
} from "jose";

export const SSO_SESSION_COOKIE = "sre_sso_session";

export function sha256Hex(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}

export function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function verifyPkceS256(verifier, challenge) {
  if (!verifier || !challenge) return false;
  const computed = crypto.createHash("sha256").update(verifier).digest("base64url");
  const a = Buffer.from(computed);
  const b = Buffer.from(String(challenge));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function getIssuerUrl(req) {
  if (process.env.SSO_ISSUER_URL) {
    return process.env.SSO_ISSUER_URL.replace(/\/$/, "");
  }
  if (req) {
    const url = new URL(req.url);
    return `${url.protocol}//${url.host}`;
  }
  return "http://localhost:3001";
}

function getInternalSecretString() {
  const secret =
    process.env.SSO_SESSION_SECRET ||
    (process.env.NODE_ENV !== "production" ? "dev-only-sso-session-secret-change-me" : "");
  if (!secret) {
    throw new Error("SSO_SESSION_SECRET is required in production.");
  }
  return secret;
}

function getSessionSecretKey() {
  return new TextEncoder().encode(getInternalSecretString());
}

export function generateNumericOtp(digits = 6) {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits;
  return String(crypto.randomInt(min, max));
}

export function hashOtp(email, otp) {
  const secret = getInternalSecretString();
  return crypto
    .createHmac("sha256", secret)
    .update(`otp:${String(email).trim().toLowerCase()}:${String(otp).trim()}`)
    .digest("hex");
}

export function hashResetToken(email, token) {
  const secret = getInternalSecretString();
  return crypto
    .createHmac("sha256", secret)
    .update(`reset:${String(email).trim().toLowerCase()}:${String(token).trim()}`)
    .digest("hex");
}

export function timingSafeEqualHex(aHex, bHex) {
  if (!aHex || !bHex) return false;
  const a = Buffer.from(String(aHex), "hex");
  const b = Buffer.from(String(bHex), "hex");
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function signSsoSession(ssoUser) {
  const key = getSessionSecretKey();
  return new SignJWT({
    sub: ssoUser.id,
    email: ssoUser.email,
    name: ssoUser.name,
    accountType: ssoUser.accountType,
    isSuperAdmin: Boolean(ssoUser.isSuperAdmin),
    tv: Number(ssoUser.tokenVersion ?? 1),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key);
}

export async function verifySsoSession(token) {
  if (!token) return null;
  try {
    const key = getSessionSecretKey();
    const { payload } = await jwtVerify(token, key);
    return payload;
  } catch {
    return null;
  }
}

const globalForKeys = globalThis;

export async function getRsaKeys() {
  if (globalForKeys.__sreSsoRsaKeys) {
    return globalForKeys.__sreSsoRsaKeys;
  }

  const kid = process.env.SSO_RSA_KEY_ID || "sre-sso-key-1";
  const pem = process.env.SSO_RSA_PRIVATE_KEY
    ? process.env.SSO_RSA_PRIVATE_KEY.replace(/\\n/g, "\n")
    : "";

  let privateKey;
  let publicKey;

  if (pem) {
    privateKey = await importPKCS8(pem, "RS256", { extractable: true });
    const jwkPriv = await exportJWK(privateKey);
    const { d, p, q, dp, dq, qi, ...publicFields } = jwkPriv;
    void d;
    void p;
    void q;
    void dp;
    void dq;
    void qi;
    publicKey = privateKey;
    const publicJwk = { ...publicFields, kid, alg: "RS256", use: "sig" };
    globalForKeys.__sreSsoRsaKeys = { privateKey, publicKey, publicJwk, kid };
    return globalForKeys.__sreSsoRsaKeys;
  }

  if (process.env.NODE_ENV === "production") {
    console.warn(
      "[sre-sso] SSO_RSA_PRIVATE_KEY is not set; generating ephemeral RSA key. Set SSO_RSA_PRIVATE_KEY in production!"
    );
  }

  const generated = await generateKeyPair("RS256", { extractable: true });
  privateKey = generated.privateKey;
  publicKey = generated.publicKey;
  const jwkPub = await exportJWK(publicKey);
  const publicJwk = { ...jwkPub, kid, alg: "RS256", use: "sig" };

  globalForKeys.__sreSsoRsaKeys = { privateKey, publicKey, publicJwk, kid };
  return globalForKeys.__sreSsoRsaKeys;
}

export async function signOidcTokens({ user, clientId, scope, nonce, issuer }) {
  const { privateKey, kid } = await getRsaKeys();

  const idClaims = {
    email: user.email,
    email_verified: true,
    name: user.name,
    npm: user.npm || null,
    accountType: user.accountType,
  };
  if (nonce) {
    idClaims.nonce = nonce;
  }

  const idToken = await new SignJWT(idClaims)
    .setProtectedHeader({ alg: "RS256", kid, typ: "JWT" })
    .setIssuer(issuer)
    .setSubject(user.id)
    .setAudience(clientId)
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(privateKey);

  const accessToken = await new SignJWT({
    scope,
    email: user.email,
    name: user.name,
    npm: user.npm || null,
    accountType: user.accountType,
  })
    .setProtectedHeader({ alg: "RS256", kid, typ: "at+jwt" })
    .setIssuer(issuer)
    .setSubject(user.id)
    .setAudience(clientId)
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(privateKey);

  return { idToken, accessToken };
}
