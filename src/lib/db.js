import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";

const connectionString = process.env.DATABASE_URL || "";

const globalForDb = globalThis;
const shouldCreateNew =
  !globalForDb.__ssoPgClient || globalForDb.__ssoPgUrl !== connectionString;

if (shouldCreateNew && globalForDb.__ssoPgClient) {
  globalForDb.__ssoPgClient.end({ timeout: 1 }).catch(() => {});
}

const client = shouldCreateNew
  ? postgres(connectionString, {
      max: 5,
      prepare: false,
      ssl: connectionString.includes("supabase")
        ? { rejectUnauthorized: false }
        : undefined,
    })
  : globalForDb.__ssoPgClient;

if (process.env.NODE_ENV !== "production") {
  globalForDb.__ssoPgClient = client;
  globalForDb.__ssoPgUrl = connectionString;
}

export const db = drizzle(client, { schema });
