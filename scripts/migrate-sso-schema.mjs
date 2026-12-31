import dotenv from "dotenv";
import postgres from "postgres";
import crypto from "crypto";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function run() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL is not set.");
    process.exit(1);
  }

  const sql = postgres(url, {
    max: 1,
    prepare: false,
    ssl: { rejectUnauthorized: false },
  });

  try {
    console.log("Creating isolated 'sso' schema and tables with RLS...");

    await sql`CREATE SCHEMA IF NOT EXISTS "sso"`;

    await sql`
      CREATE TABLE IF NOT EXISTS "sso"."sso_user" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "email" varchar(255) UNIQUE NOT NULL,
        "passwordHash" varchar(255) NOT NULL,
        "name" varchar(255) NOT NULL,
        "npm" varchar(64),
        "accountType" varchar(32) DEFAULT 'MEMBER' NOT NULL,
        "isActive" boolean DEFAULT true NOT NULL,
        "isSuperAdmin" boolean DEFAULT false NOT NULL,
        "lastLoginAt" timestamp,
        "createdAt" timestamp DEFAULT now() NOT NULL,
        "updatedAt" timestamp DEFAULT now() NOT NULL
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS "sso"."sso_client" (
        "id" serial PRIMARY KEY NOT NULL,
        "clientId" varchar(120) UNIQUE NOT NULL,
        "clientSecretHash" varchar(255) NOT NULL,
        "name" varchar(255) NOT NULL,
        "description" text,
        "launchUrl" varchar(500) NOT NULL,
        "redirectUris" jsonb DEFAULT '[]'::jsonb NOT NULL,
        "allowedAccountTypes" jsonb DEFAULT '["ALL"]'::jsonb NOT NULL,
        "showInLauncher" boolean DEFAULT true NOT NULL,
        "isActive" boolean DEFAULT true NOT NULL,
        "createdAt" timestamp DEFAULT now() NOT NULL,
        "updatedAt" timestamp DEFAULT now() NOT NULL
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS "sso"."sso_auth_code" (
        "id" serial PRIMARY KEY NOT NULL,
        "codeHash" varchar(128) UNIQUE NOT NULL,
        "userId" uuid NOT NULL REFERENCES "sso"."sso_user"("id") ON DELETE CASCADE,
        "clientId" varchar(120) NOT NULL,
        "redirectUri" varchar(500) NOT NULL,
        "scope" varchar(255) DEFAULT 'openid email profile' NOT NULL,
        "nonce" varchar(255),
        "codeChallenge" varchar(255),
        "codeChallengeMethod" varchar(16),
        "expiresAt" timestamp NOT NULL,
        "usedAt" timestamp,
        "createdAt" timestamp DEFAULT now() NOT NULL
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS "sso"."sso_login_log" (
        "id" serial PRIMARY KEY NOT NULL,
        "userId" uuid REFERENCES "sso"."sso_user"("id") ON DELETE SET NULL,
        "email" varchar(255) NOT NULL,
        "status" varchar(32) NOT NULL,
        "clientId" varchar(120),
        "ipAddress" varchar(64),
        "createdAt" timestamp DEFAULT now() NOT NULL
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS "sso"."sso_password_reset_otp" (
        "id" serial PRIMARY KEY NOT NULL,
        "userId" uuid NOT NULL REFERENCES "sso"."sso_user"("id") ON DELETE CASCADE,
        "email" varchar(255) NOT NULL,
        "otpHash" varchar(128) NOT NULL,
        "attempts" integer DEFAULT 0 NOT NULL,
        "expiresAt" timestamp NOT NULL,
        "verifiedAt" timestamp,
        "resetTokenHash" varchar(128),
        "resetTokenExpiresAt" timestamp,
        "usedAt" timestamp,
        "createdAt" timestamp DEFAULT now() NOT NULL
      )
    `;

    await sql`
      ALTER TABLE "sso"."sso_user"
      ADD COLUMN IF NOT EXISTS "tokenVersion" integer DEFAULT 1 NOT NULL
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS "sso"."sso_admin_audit_log" (
        "id" serial PRIMARY KEY NOT NULL,
        "actorUserId" uuid REFERENCES "sso"."sso_user"("id") ON DELETE SET NULL,
        "actorEmail" varchar(255) NOT NULL,
        "action" varchar(64) NOT NULL,
        "targetType" varchar(32) NOT NULL,
        "targetId" varchar(128),
        "details" jsonb,
        "ipAddress" varchar(64),
        "createdAt" timestamp DEFAULT now() NOT NULL
      )
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS "idx_sso_login_log_rate_limit"
      ON "sso"."sso_login_log" ("email", "status", "createdAt" DESC)
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS "idx_sso_pwd_reset_otp_email"
      ON "sso"."sso_password_reset_otp" ("email", "createdAt" DESC)
    `;

    // Enable RLS on every sso table (blocks direct Supabase Data API access via anon/authenticated keys)
    await sql`ALTER TABLE "sso"."sso_user" ENABLE ROW LEVEL SECURITY`;
    await sql`ALTER TABLE "sso"."sso_client" ENABLE ROW LEVEL SECURITY`;
    await sql`ALTER TABLE "sso"."sso_auth_code" ENABLE ROW LEVEL SECURITY`;
    await sql`ALTER TABLE "sso"."sso_login_log" ENABLE ROW LEVEL SECURITY`;
    await sql`ALTER TABLE "sso"."sso_password_reset_otp" ENABLE ROW LEVEL SECURITY`;
    await sql`ALTER TABLE "sso"."sso_admin_audit_log" ENABLE ROW LEVEL SECURITY`;

    // Seed default Portal client if PORTAL_CLIENT_ID & PORTAL_CLIENT_SECRET are provided
    const clientId = process.env.PORTAL_CLIENT_ID || "sre-portal-main";
    const rawSecret = process.env.PORTAL_CLIENT_SECRET;
    const portalBase = (process.env.PORTAL_BASE_URL || "http://localhost:3000").replace(/\/$/, "");

    if (rawSecret) {
      const secretHash = crypto.createHash("sha256").update(rawSecret).digest("hex");
      const redirectUris = [`${portalBase}/api/auth/callback/sre-sso`];
      await sql`
        INSERT INTO "sso"."sso_client"
          ("clientId", "clientSecretHash", "name", "description", "launchUrl", "redirectUris", "allowedAccountTypes", "showInLauncher", "isActive")
        VALUES
          (
            ${clientId},
            ${secretHash},
            'Portal Utama SRE UPNVJT',
            'Portal akademik, quest, presensi, work order, dan manajemen organisasi SRE.',
            ${`${portalBase}/api/auth/signin/sre-sso`},
            ${sql.json(redirectUris)},
            ${sql.json(["ALL"])},
            true,
            true
          )
        ON CONFLICT ("clientId") DO NOTHING
      `;
      console.log(`Seeded client '${clientId}' for ${portalBase}.`);
    }

    console.log("Done! Schema 'sso' and RLS verified.");
  } finally {
    await sql.end();
  }
}

run().catch((err) => {
  console.error("Migration error:", err);
  process.exit(1);
});
