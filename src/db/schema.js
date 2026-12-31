import {
  pgSchema,
  serial,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

export const ssoSchema = pgSchema("sso");

export const ssoUser = ssoSchema.table("sso_user", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 255 }).unique().notNull(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  npm: varchar("npm", { length: 64 }),
  accountType: varchar("accountType", { length: 32 }).default("MEMBER").notNull(), // 'MEMBER' | 'STAFF' | 'ADMIN'
  isActive: boolean("isActive").default(true).notNull(),
  isSuperAdmin: boolean("isSuperAdmin").default(false).notNull(),
  tokenVersion: integer("tokenVersion").default(1).notNull(),
  lastLoginAt: timestamp("lastLoginAt", { mode: "date" }),
  createdAt: timestamp("createdAt", { mode: "date" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).$defaultFn(() => new Date()).notNull(),
});

export const ssoClient = ssoSchema.table("sso_client", {
  id: serial("id").primaryKey(),
  clientId: varchar("clientId", { length: 120 }).unique().notNull(),
  clientSecretHash: varchar("clientSecretHash", { length: 255 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  launchUrl: varchar("launchUrl", { length: 500 }).notNull(),
  redirectUris: jsonb("redirectUris").default([]).notNull(),
  allowedAccountTypes: jsonb("allowedAccountTypes").default(["ALL"]).notNull(),
  showInLauncher: boolean("showInLauncher").default(true).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).$defaultFn(() => new Date()).notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).$defaultFn(() => new Date()).notNull(),
});

export const ssoAuthCode = ssoSchema.table("sso_auth_code", {
  id: serial("id").primaryKey(),
  codeHash: varchar("codeHash", { length: 128 }).unique().notNull(),
  userId: uuid("userId")
    .references(() => ssoUser.id, { onDelete: "cascade" })
    .notNull(),
  clientId: varchar("clientId", { length: 120 }).notNull(),
  redirectUri: varchar("redirectUri", { length: 500 }).notNull(),
  scope: varchar("scope", { length: 255 }).default("openid email profile").notNull(),
  nonce: varchar("nonce", { length: 255 }),
  codeChallenge: varchar("codeChallenge", { length: 255 }),
  codeChallengeMethod: varchar("codeChallengeMethod", { length: 16 }),
  expiresAt: timestamp("expiresAt", { mode: "date" }).notNull(),
  usedAt: timestamp("usedAt", { mode: "date" }),
  createdAt: timestamp("createdAt", { mode: "date" }).$defaultFn(() => new Date()).notNull(),
});

export const ssoLoginLog = ssoSchema.table("sso_login_log", {
  id: serial("id").primaryKey(),
  userId: uuid("userId").references(() => ssoUser.id, { onDelete: "set null" }),
  email: varchar("email", { length: 255 }).notNull(),
  status: varchar("status", { length: 32 }).notNull(), // 'SUCCESS' | 'FAILED'
  clientId: varchar("clientId", { length: 120 }),
  ipAddress: varchar("ipAddress", { length: 64 }),
  createdAt: timestamp("createdAt", { mode: "date" }).$defaultFn(() => new Date()).notNull(),
});

export const ssoPasswordResetOtp = ssoSchema.table("sso_password_reset_otp", {
  id: serial("id").primaryKey(),
  userId: uuid("userId")
    .references(() => ssoUser.id, { onDelete: "cascade" })
    .notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  otpHash: varchar("otpHash", { length: 128 }).notNull(),
  attempts: integer("attempts").default(0).notNull(),
  expiresAt: timestamp("expiresAt", { mode: "date" }).notNull(),
  verifiedAt: timestamp("verifiedAt", { mode: "date" }),
  resetTokenHash: varchar("resetTokenHash", { length: 128 }),
  resetTokenExpiresAt: timestamp("resetTokenExpiresAt", { mode: "date" }),
  usedAt: timestamp("usedAt", { mode: "date" }),
  createdAt: timestamp("createdAt", { mode: "date" }).$defaultFn(() => new Date()).notNull(),
});

export const ssoAdminAuditLog = ssoSchema.table("sso_admin_audit_log", {
  id: serial("id").primaryKey(),
  actorUserId: uuid("actorUserId").references(() => ssoUser.id, { onDelete: "set null" }),
  actorEmail: varchar("actorEmail", { length: 255 }).notNull(),
  action: varchar("action", { length: 64 }).notNull(),
  targetType: varchar("targetType", { length: 32 }).notNull(),
  targetId: varchar("targetId", { length: 128 }),
  details: jsonb("details"),
  ipAddress: varchar("ipAddress", { length: 64 }),
  createdAt: timestamp("createdAt", { mode: "date" }).$defaultFn(() => new Date()).notNull(),
});
