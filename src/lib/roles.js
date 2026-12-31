export const SSO_ROLES = ["ADMIN", "OFFICER", "MENTOR", "MEMBER"];

export const ROLE_META = {
  ADMIN: {
    label: "ADMIN",
    desc: "Akses penuh semua layanan & panel admin SSO.",
    badgeClass: "bg-[#fef3c7]/12 text-[#fde68a] border-[#fde68a]/35",
  },
  OFFICER: {
    label: "OFFICER",
    desc: "Akses layanan internal pengurus & layanan umum.",
    badgeClass: "bg-[#152921] text-[#34d399] border-[#4e7a66]",
  },
  MENTOR: {
    label: "MENTOR",
    desc: "Akses layanan pendampingan/mentor & layanan umum.",
    badgeClass: "bg-[#0d2429] text-[#67e8f9] border-[#0e7490]/60",
  },
  MEMBER: {
    label: "MEMBER",
    desc: "Hanya akses layanan yang diizinkan untuk anggota.",
    badgeClass: "bg-[#0f241c] text-[#b9d4c7] border-[#284237]",
  },
};

export function normalizeRole(value) {
  const upper = String(value || "").trim().toUpperCase();
  if (upper === "ADMIN" || upper === "SUPER_ADMIN") return "ADMIN";
  if (upper === "OFFICER" || upper === "STAFF") return "OFFICER";
  if (upper === "MENTOR") return "MENTOR";
  return "MEMBER";
}

export function isAdminUser(user) {
  if (!user) return false;
  return Boolean(user.isSuperAdmin) || normalizeRole(user.accountType) === "ADMIN";
}

export function parseJsonArray(value, fallback = []) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export function normalizeAllowedRoles(value) {
  const raw = parseJsonArray(value, ["ALL"]);
  if (raw.length === 0) return ["ALL"];

  const normalized = raw.map((r) => {
    const upper = String(r || "").trim().toUpperCase();
    if (upper === "ALL") return "ALL";
    if (upper === "STAFF" || upper === "OFFICER") return "OFFICER";
    if (upper === "MENTOR") return "MENTOR";
    if (upper === "ADMIN" || upper === "SUPER_ADMIN") return "ADMIN";
    if (upper === "MEMBER") return "MEMBER";
    return upper;
  });

  const unique = [...new Set(normalized)];
  if (unique.includes("ALL")) return ["ALL"];

  const valid = unique.filter((r) => SSO_ROLES.includes(r));
  if (valid.length === 0) return ["ADMIN"];
  if (SSO_ROLES.every((r) => valid.includes(r))) return ["ALL"];
  return valid;
}

export function canAccessClient(user, client) {
  if (!user || !client) return false;
  if (isAdminUser(user)) return true;
  const allowed = normalizeAllowedRoles(client.allowedAccountTypes);
  if (allowed.includes("ALL")) return true;
  return allowed.includes(normalizeRole(user.accountType));
}
