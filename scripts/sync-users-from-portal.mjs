import dotenv from "dotenv";
import postgres from "postgres";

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
    console.log("Syncing users from public.user into sso.sso_user...");
    const portalUsers = await sql`
      SELECT u."name", LOWER(u."email") AS email, u."password", u."npm", u."isActive", r."name" AS "roleName"
      FROM "public"."user" u
      LEFT JOIN "public"."role" r ON r."id" = u."roleId"
    `;

    let synced = 0;
    for (const u of portalUsers) {
      const upperRole = String(u.roleName || "").toUpperCase();
      const isSuperAdmin = upperRole === "SUPER_ADMIN";
      const accountType = isSuperAdmin || upperRole === "ADMIN"
        ? "ADMIN"
        : upperRole === "MENTOR"
        ? "MENTOR"
        : upperRole === "MEMBER"
        ? "MEMBER"
        : "OFFICER";

      await sql`
        INSERT INTO "sso"."sso_user" ("email", "passwordHash", "name", "npm", "accountType", "isActive", "isSuperAdmin")
        VALUES (${u.email}, ${u.password}, ${u.name}, ${u.npm}, ${accountType}, ${u.isActive}, ${isSuperAdmin})
        ON CONFLICT ("email") DO UPDATE SET
          "name" = EXCLUDED."name",
          "npm" = EXCLUDED."npm",
          "accountType" = EXCLUDED."accountType",
          "isActive" = EXCLUDED."isActive",
          "isSuperAdmin" = EXCLUDED."isSuperAdmin",
          "updatedAt" = now()
      `;
      synced += 1;
    }

    console.log(`Synced ${synced} users into sso.sso_user (preserving bcrypt passwords).`);
  } finally {
    await sql.end();
  }
}

run().catch((err) => {
  console.error("Sync error:", err);
  process.exit(1);
});
