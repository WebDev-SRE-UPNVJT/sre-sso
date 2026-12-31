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
    const secret = crypto.randomBytes(32).toString("hex");
    const hash = crypto.createHash("sha256").update(secret).digest("hex");
    const rows = await sql`
      SELECT "id", "clientId", "launchUrl", "redirectUris"
      FROM "sso"."sso_client"
      ORDER BY "id" ASC
      LIMIT 1
    `;

    if (rows.length === 0) {
      console.error("No client found in sso.sso_client. Run npm run db:migrate first.");
      process.exit(1);
    }

    await sql`
      UPDATE "sso"."sso_client"
      SET "clientSecretHash" = ${hash}, "updatedAt" = now()
      WHERE "id" = ${rows[0].id}
    `;

    console.log("SSO_ISSUER_URL=" + JSON.stringify(process.env.SSO_ISSUER_URL || "http://localhost:3001"));
    console.log("SSO_CLIENT_ID=" + JSON.stringify(rows[0].clientId));
    console.log("SSO_CLIENT_SECRET=" + JSON.stringify(secret));
    console.log("REDIRECT_URIS=" + JSON.stringify(rows[0].redirectUris));
  } finally {
    await sql.end();
  }
}

run().catch((err) => {
  console.error("Rotate secret error:", err);
  process.exit(1);
});
