"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  AppWindow,
  ArrowUpRight,
  Calendar,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Globe,
  KeyRound,
  Layers,
  Link2,
  LogOut,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  ROLE_META,
  SSO_ROLES,
  canAccessClient,
  normalizeAllowedRoles,
} from "@/lib/roles";

function getAppVisual(app) {
  const key = `${app.clientId || ""} ${app.name || ""}`.toLowerCase();
  if (key.includes("short") || key.includes("link") || key.includes("url")) {
    return { Icon: Link2 };
  }
  if (key.includes("portal") || key.includes("main") || key.includes("utama")) {
    return { Icon: Globe };
  }
  if (key.includes("event") || key.includes("acara") || key.includes("agenda")) {
    return { Icon: Calendar };
  }
  if (key.includes("doc") || key.includes("arsip") || key.includes("surat")) {
    return { Icon: FileText };
  }
  if (key.includes("admin") || key.includes("manage") || key.includes("setting")) {
    return { Icon: Settings };
  }
  return { Icon: AppWindow };
}

function getRoleBadgeClass(role, isDark) {
  if (isDark) {
    return ROLE_META[role]?.badgeClass || "bg-[#0f2f23] text-[#34d399] border-[#4e7a66]";
  }
  if (role === "ADMIN") return "bg-[#fef3c7] text-[#92400e] border-[#f59e0b]/40";
  if (role === "OFFICER") return "bg-[#ecfdf5] text-[#065f46] border-[#10b981]/40";
  if (role === "MENTOR") return "bg-[#ecfeff] text-[#155e75] border-[#06b6d4]/40";
  return "bg-[#f2f7f4] text-[#183328] border-[#cbd9d2]";
}

function RoleCheckboxGroup({ selected, onChange, isDark }) {
  const isAll = selected.includes("ALL") || SSO_ROLES.every((r) => selected.includes(r));

  const toggleAll = () => {
    onChange(isAll ? ["OFFICER", "ADMIN"] : ["ALL"]);
  };

  const toggleRole = (role) => {
    const current = isAll ? [...SSO_ROLES] : [...selected];
    const next = current.includes(role)
      ? current.filter((r) => r !== role)
      : [...current, role];

    if (next.length === 0) return;
    if (SSO_ROLES.every((r) => next.includes(r))) {
      onChange(["ALL"]);
    } else {
      onChange(SSO_ROLES.filter((r) => next.includes(r)));
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={toggleAll}
          className={`px-3.5 py-2 rounded-[10px] text-[12.5px] font-semibold border transition-colors cursor-pointer ${
            isAll
              ? isDark
                ? "bg-[#34d399] text-[#052016] border-[#34d399]"
                : "bg-[#06241a] text-white border-[#06241a]"
              : isDark
              ? "bg-[#041710] text-[#9ec0b0] border-[#1c3d2f] hover:border-[#34d399]/60"
              : "bg-white text-[#435e53] border-[#cbd9d2] hover:border-[#047857]"
          }`}
        >
          Semua Role
        </button>

        {SSO_ROLES.map((role) => {
          const checked = isAll || selected.includes(role);
          return (
            <button
              key={role}
              type="button"
              onClick={() => toggleRole(role)}
              aria-pressed={checked}
              className={`px-3.5 py-2 rounded-[10px] text-[12.5px] font-semibold border inline-flex items-center gap-2 transition-colors cursor-pointer ${
                checked
                  ? isDark
                    ? "bg-[#0f2f23] text-[#34d399] border-[#34d399]/70"
                    : "bg-[#ecfdf5] text-[#065f46] border-[#047857]"
                  : isDark
                  ? "bg-[#041710] text-[#7a9488] border-[#1c3d2f] hover:border-[#34d399]/50"
                  : "bg-white text-[#5c7469] border-[#cbd9d2] hover:border-[#047857]"
              }`}
            >
              <span
                className={`w-4 h-4 rounded-[4px] border flex items-center justify-center ${
                  checked
                    ? isDark
                      ? "bg-[#34d399] border-[#34d399] text-[#052016]"
                      : "bg-[#047857] border-[#047857] text-white"
                    : isDark
                    ? "border-[#4e665a]"
                    : "border-[#9cb5a9]"
                }`}
              >
                {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
              </span>
              <span>{role}</span>
            </button>
          );
        })}
      </div>
      <p className={`text-[12.5px] ${isDark ? "text-[#8ba599]" : "text-[#435e53]"}`}>
        Matikan <strong>MEMBER</strong> untuk layanan internal seperti Shortlink agar tidak tampil di dashboard anggota.
      </p>
    </div>
  );
}

function RoleBadges({ allowedAccountTypes, isDark }) {
  const roles = normalizeAllowedRoles(allowedAccountTypes);
  if (roles.includes("ALL")) {
    return (
      <span
        className={`px-2.5 py-0.5 rounded-[6px] border text-[11px] font-semibold uppercase tracking-wide ${
          isDark
            ? "bg-[#0f2f23] border-[#2f5244] text-[#9be8c7]"
            : "bg-[#ecfdf5] border-[#a7f3d0] text-[#065f46]"
        }`}
      >
        Semua Role
      </span>
    );
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {roles.map((r) => (
        <span
          key={r}
          className={`px-2.5 py-0.5 rounded-[6px] border text-[11px] font-semibold uppercase tracking-wide ${getRoleBadgeClass(
            r,
            isDark
          )}`}
        >
          {r}
        </span>
      ))}
    </div>
  );
}

export default function LauncherClient({ user, initialClients, initialAllClients }) {
  const isAdmin = Boolean(user.isAdmin || user.isSuperAdmin || user.accountType === "ADMIN");
  const firstName = (user.name || "Pengguna").split(" ")[0];

  // Theme state persisted in localStorage (default: light to match /login & /forgot-password)
  const themeStorageKey = "sre_sso_theme";
  const theme = useSyncExternalStore(
    (onStoreChange) => {
      const handleStorage = (e) => {
        if (!e.key || e.key === themeStorageKey) onStoreChange();
      };
      window.addEventListener("storage", handleStorage);
      window.addEventListener("sre-theme-updated", onStoreChange);
      return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener("sre-theme-updated", onStoreChange);
      };
    },
    () => {
      try {
        const stored = window.localStorage.getItem(themeStorageKey);
        return stored === "dark" ? "dark" : "light";
      } catch {
        return "light";
      }
    },
    () => "light"
  );

  const isDark = theme === "dark";

  const toggleTheme = () => {
    const next = isDark ? "light" : "dark";
    try {
      window.localStorage.setItem(themeStorageKey, next);
      window.dispatchEvent(new Event("sre-theme-updated"));
    } catch {
      // ignore
    }
  };

  const [activeTab, setActiveTab] = useState("launcher"); // 'launcher' | 'apps' | 'users'
  const [appFilter, setAppFilter] = useState("ALL"); // 'ALL' | 'RECENT' | 'GENERAL' | 'RESTRICTED'
  const [appSearch, setAppSearch] = useState("");
  const [allClients, setAllClients] = useState(
    isAdmin ? initialAllClients || initialClients || [] : initialClients || []
  );

  const [clockText, setClockText] = useState("");
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const time = now.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
      const date = now.toLocaleDateString("id-ID", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });
      setClockText(`${date} · ${time} WIB`);
    };
    updateClock();
    const id = setInterval(updateClock, 15000);
    return () => clearInterval(id);
  }, []);

  // Recently used apps persisted in localStorage per user
  const recentStorageKey = `sre_sso_recent_apps_${user.id}`;
  const recentRaw = useSyncExternalStore(
    (onStoreChange) => {
      const handleStorage = (e) => {
        if (!e.key || e.key === recentStorageKey) onStoreChange();
      };
      window.addEventListener("storage", handleStorage);
      window.addEventListener("sre-recent-apps-updated", onStoreChange);
      return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener("sre-recent-apps-updated", onStoreChange);
      };
    },
    () => {
      try {
        return window.localStorage.getItem(recentStorageKey) || "[]";
      } catch {
        return "[]";
      }
    },
    () => "[]"
  );

  const recentClientIds = useMemo(() => {
    try {
      const parsed = JSON.parse(recentRaw);
      return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
    } catch {
      return [];
    }
  }, [recentRaw]);

  const recordRecentApp = (clientId) => {
    if (!clientId) return;
    const next = [clientId, ...recentClientIds.filter((id) => id !== clientId)].slice(0, 12);
    try {
      window.localStorage.setItem(recentStorageKey, JSON.stringify(next));
      window.dispatchEvent(new Event("sre-recent-apps-updated"));
    } catch {
      // ignore
    }
  };

  const clearRecentApps = () => {
    try {
      window.localStorage.removeItem(recentStorageKey);
      window.dispatchEvent(new Event("sre-recent-apps-updated"));
    } catch {
      // ignore
    }
  };

  // Password modal
  const [passwordModal, setPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [pwdMsg, setPwdMsg] = useState(null);

  // App create/edit form state
  const [editingClient, setEditingClient] = useState(null);
  const [appName, setAppName] = useState("");
  const [appClientId, setAppClientId] = useState("");
  const [appLaunchUrl, setAppLaunchUrl] = useState("");
  const [appRedirectUris, setAppRedirectUris] = useState("");
  const [appDescription, setAppDescription] = useState("");
  const [appAllowedRoles, setAppAllowedRoles] = useState(["ALL"]);
  const [appShowInLauncher, setAppShowInLauncher] = useState(true);
  const [appIsActive, setAppIsActive] = useState(true);
  const [createdSecret, setCreatedSecret] = useState(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [appMsg, setAppMsg] = useState(null);

  // User manager state
  const [ssoUsers, setSsoUsers] = useState([]);
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [uName, setUName] = useState("");
  const [uEmail, setUEmail] = useState("");
  const [uNpm, setUNpm] = useState("");
  const [uPassword, setUPassword] = useState("");
  const [uRole, setURole] = useState("MEMBER");
  const [showUPassword, setShowUPassword] = useState(false);
  const [userMsg, setUserMsg] = useState(null);

  // Admin reset password modal for a user
  const [resetTargetUser, setResetTargetUser] = useState(null);
  const [adminNewPassword, setAdminNewPassword] = useState("");
  const [showAdminNewPwd, setShowAdminNewPwd] = useState(false);

  useEffect(() => {
    if (!passwordModal && !resetTargetUser) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setPasswordModal(false);
        setResetTargetUser(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [passwordModal, resetTargetUser]);

  // Admin activity logs state
  const [loginLogs, setLoginLogs] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [logsLoaded, setLogsLoaded] = useState(false);
  const [logStatusFilter, setLogStatusFilter] = useState("ALL");
  const [logSearch, setLogSearch] = useState("");

  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [saving, setSaving] = useState(false);

  const visibleClients = useMemo(() => {
    if (!isAdmin) return initialClients || [];
    return allClients
      .filter((c) => c.isActive !== false)
      .filter((c) => c.showInLauncher || isAdmin)
      .filter((c) => canAccessClient(user, c));
  }, [allClients, initialClients, isAdmin, user]);

  const recentValidCount = useMemo(() => {
    const visibleSet = new Set(visibleClients.map((c) => c.clientId));
    return recentClientIds.filter((id) => visibleSet.has(id)).length;
  }, [recentClientIds, visibleClients]);

  const displayedLauncherApps = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    const matchesSearch = (app) => {
      if (!q) return true;
      return (
        (app.name || "").toLowerCase().includes(q) ||
        (app.clientId || "").toLowerCase().includes(q) ||
        (app.description || "").toLowerCase().includes(q)
      );
    };

    if (appFilter === "RECENT") {
      const byClientId = new Map(visibleClients.map((c) => [c.clientId, c]));
      return recentClientIds
        .map((id) => byClientId.get(id))
        .filter(Boolean)
        .filter(matchesSearch);
    }

    return visibleClients.filter((app) => {
      const roles = normalizeAllowedRoles(app.allowedAccountTypes);
      const isGeneral = roles.includes("ALL");
      if (appFilter === "GENERAL" && !isGeneral) return false;
      if (appFilter === "RESTRICTED" && isGeneral) return false;
      return matchesSearch(app);
    });
  }, [visibleClients, appFilter, appSearch, recentClientIds]);

  const roleMeta = ROLE_META[user.accountType] || ROLE_META.MEMBER;

  const resetAppForm = () => {
    setEditingClient(null);
    setAppName("");
    setAppClientId("");
    setAppLaunchUrl("");
    setAppRedirectUris("");
    setAppDescription("");
    setAppAllowedRoles(["ALL"]);
    setAppShowInLauncher(true);
    setAppIsActive(true);
  };

  const startEditClient = (client) => {
    setEditingClient(client);
    setCreatedSecret(null);
    setAppMsg(null);
    setAppName(client.name || "");
    setAppClientId(client.clientId || "");
    setAppLaunchUrl(client.launchUrl || "");
    setAppRedirectUris(Array.isArray(client.redirectUris) ? client.redirectUris.join("\n") : "");
    setAppDescription(client.description || "");
    setAppAllowedRoles(normalizeAllowedRoles(client.allowedAccountTypes));
    setAppShowInLauncher(Boolean(client.showInLauncher));
    setAppIsActive(client.isActive !== false);
  };

  const handleSaveClient = async (e) => {
    e.preventDefault();
    setAppMsg(null);
    setCreatedSecret(null);
    setSaving(true);

    const parsedUris = appRedirectUris
      .split(/[\n,]/)
      .map((u) => u.trim())
      .filter(Boolean);

    try {
      if (editingClient) {
        const res = await fetch("/api/admin/clients", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingClient.id,
            name: appName,
            description: appDescription,
            launchUrl: appLaunchUrl,
            redirectUris: parsedUris,
            allowedAccountTypes: appAllowedRoles,
            showInLauncher: appShowInLauncher,
            isActive: appIsActive,
          }),
        });
        const data = await res.json();
        if (res.ok && data.client) {
          setAllClients((prev) => prev.map((c) => (c.id === data.client.id ? data.client : c)));
          setAppMsg({ type: "ok", text: `Perubahan untuk "${data.client.name}" disimpan.` });
          resetAppForm();
        } else {
          setAppMsg({ type: "err", text: data.error || "Gagal memperbarui aplikasi." });
        }
      } else {
        const res = await fetch("/api/admin/clients", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: appName,
            clientId: appClientId,
            launchUrl: appLaunchUrl,
            redirectUris: parsedUris,
            description: appDescription,
            allowedAccountTypes: appAllowedRoles,
            showInLauncher: appShowInLauncher,
          }),
        });
        const data = await res.json();
        if (res.ok && data.client) {
          setAllClients((prev) => [data.client, ...prev]);
          setCreatedSecret({ clientId: data.client.clientId, secret: data.clientSecret });
          setAppMsg({ type: "ok", text: `Aplikasi "${data.client.name}" berhasil ditambahkan.` });
          resetAppForm();
        } else {
          setAppMsg({ type: "err", text: data.error || "Gagal menambah aplikasi." });
        }
      }
    } catch {
      setAppMsg({ type: "err", text: "Kesalahan koneksi." });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClient = async (client) => {
    try {
      const res = await fetch(`/api/admin/clients?id=${client.id}`, { method: "DELETE" });
      if (res.ok) {
        setAllClients((prev) => prev.filter((c) => c.id !== client.id));
        if (editingClient?.id === client.id) resetAppForm();
      }
    } catch {
      // ignore
    }
  };

  const loadUsers = async () => {
    try {
      const res = await fetch("/api/admin/users");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setSsoUsers(data);
          setUsersLoaded(true);
        }
      }
    } catch {
      // ignore
    }
  };

  const loadLogs = async () => {
    try {
      const res = await fetch("/api/admin/logs");
      if (res.ok) {
        const data = await res.json();
        setLoginLogs(Array.isArray(data.loginLogs) ? data.loginLogs : []);
        setAuditLogs(Array.isArray(data.auditLogs) ? data.auditLogs : []);
        setLogsLoaded(true);
      }
    } catch {
      // ignore
    }
  };

  const handleSwitchTab = (tab) => {
    setActiveTab(tab);
    if (tab === "users" && !usersLoaded) {
      loadUsers();
    }
    if (tab === "logs" && !logsLoaded) {
      loadLogs();
    }
  };

  const handleRotateClientSecret = async (client) => {
    setAppMsg(null);
    setCreatedSecret(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/clients", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: client.id, rotateSecret: true }),
      });
      const data = await res.json();
      if (res.ok && data.clientSecret) {
        setCreatedSecret({ clientId: client.clientId, secret: data.clientSecret });
        setAppMsg({
          type: "ok",
          text: `Client secret untuk "${client.name}" diputar. Perbarui env aplikasi client sekarang.`,
        });
      } else {
        setAppMsg({ type: "err", text: data.error || "Gagal memutar client secret." });
      }
    } catch {
      setAppMsg({ type: "err", text: "Kesalahan koneksi." });
    } finally {
      setSaving(false);
    }
  };

  const handleAdminResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTargetUser || adminNewPassword.length < 6) return;
    setUserMsg(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: resetTargetUser.id, newPassword: adminNewPassword }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setUserMsg({
          type: "ok",
          text: `Password ${data.user.email} berhasil direset dan semua sesi lamanya dicabut.`,
        });
        setResetTargetUser(null);
        setAdminNewPassword("");
      } else {
        setUserMsg({ type: "err", text: data.error || "Gagal mereset password." });
      }
    } catch {
      setUserMsg({ type: "err", text: "Kesalahan koneksi." });
    } finally {
      setSaving(false);
    }
  };

  const handleLogoutAllDevices = async () => {
    setLoggingOutAll(true);
    try {
      await fetch("/api/auth/logout-all", { method: "POST" });
      window.location.replace("/login");
    } catch {
      setLoggingOutAll(false);
    }
  };

  const handleCreateSsoUser = async (e) => {
    e.preventDefault();
    setUserMsg(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: uName,
          email: uEmail,
          npm: uNpm,
          password: uPassword,
          accountType: uRole,
        }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setSsoUsers((prev) => [data.user, ...prev]);
        setUName("");
        setUEmail("");
        setUNpm("");
        setUPassword("");
        setURole("MEMBER");
        setUserMsg({ type: "ok", text: `Akun ${data.user.email} (${data.user.accountType}) ditambahkan.` });
      } else {
        setUserMsg({ type: "err", text: data.error || "Gagal menambah akun." });
      }
    } catch {
      setUserMsg({ type: "err", text: "Kesalahan koneksi." });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateUserRole = async (targetUser, nextRole) => {
    setUserMsg(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: targetUser.id, accountType: nextRole }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setSsoUsers((prev) => prev.map((u) => (u.id === data.user.id ? data.user : u)));
        setUserMsg({ type: "ok", text: `Role ${data.user.name} diubah ke ${data.user.accountType}.` });
      } else {
        setUserMsg({ type: "err", text: data.error || "Gagal mengubah role." });
      }
    } catch {
      setUserMsg({ type: "err", text: "Kesalahan koneksi." });
    }
  };

  const handleToggleUserActive = async (targetUser) => {
    setUserMsg(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: targetUser.id, isActive: !targetUser.isActive }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setSsoUsers((prev) => prev.map((u) => (u.id === data.user.id ? data.user : u)));
      } else {
        setUserMsg({ type: "err", text: data.error || "Gagal memperbarui status." });
      }
    } catch {
      setUserMsg({ type: "err", text: "Kesalahan koneksi." });
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdMsg(null);
    setSaving(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        setPwdMsg({ type: "ok", text: "Password terpusat berhasil diperbarui." });
        setCurrentPassword("");
        setNewPassword("");
      } else {
        setPwdMsg({ type: "err", text: data.error || "Gagal mengganti password." });
      }
    } catch {
      setPwdMsg({ type: "err", text: "Kesalahan koneksi." });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.replace("/login");
  };

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return ssoUsers.filter((u) => {
      if (roleFilter !== "ALL" && u.accountType !== roleFilter) return false;
      if (!q) return true;
      return (
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.npm || "").toLowerCase().includes(q)
      );
    });
  }, [ssoUsers, userSearch, roleFilter]);

  const roleCounts = useMemo(() => {
    const counts = { ALL: ssoUsers.length, ADMIN: 0, OFFICER: 0, MENTOR: 0, MEMBER: 0 };
    for (const u of ssoUsers) {
      if (counts[u.accountType] !== undefined) counts[u.accountType] += 1;
    }
    return counts;
  }, [ssoUsers]);

  // Shared theme tokens aligned with /login & /forgot-password
  const pageClass = isDark
    ? "sso-dashboard-backdrop text-white"
    : "bg-white text-[#082419]";
  const headerBorderClass = isDark ? "border-white/10" : "border-[#e3ede7]";
  const cardClass = isDark
    ? "bg-[#082017] border-[#173d2e]"
    : "bg-[#f8fbf9] border-[#dce7e1]";
  const inputClass = isDark
    ? "bg-[#041710] border-[#1c3d2f] focus:border-[#34d399] text-white placeholder:text-[#6f8f81]"
    : "bg-white border-[#cbd9d2] focus:border-[#047857] text-[#06241a] placeholder:text-[#5c7469]";
  const mutedTextClass = isDark ? "text-[#9ec0b0]" : "text-[#435e53]";
  const primaryBtnClass = isDark
    ? "bg-[#34d399] hover:bg-[#10b981] text-[#052016]"
    : "bg-[#06241a] hover:bg-[#065f46] text-white";

  return (
    <div className={`sso-login-scope relative min-h-[100dvh] flex flex-col overflow-x-hidden transition-colors duration-300 ${pageClass}`}>
      {/* Top Bar */}
      <header className={`relative z-20 max-w-6xl w-full mx-auto px-5 sm:px-8 pt-6 pb-4 flex flex-wrap items-center justify-between gap-4 border-b ${headerBorderClass}`}>
        <div className="flex items-center gap-4 min-w-0">
          <Image
            src="/images/sre-logo-white.webp"
            alt="SRE UPN Veteran Jawa Timur"
            width={1101}
            height={204}
            priority
            className={`${isDark ? "" : "sso-logo-dark"} h-7 sm:h-8 w-auto shrink-0 select-none`}
          />
          {clockText && (
            <span
              className={`hidden md:inline text-[13.5px] pl-4 border-l tabular-nums ${
                isDark ? "text-[#9ec0b0] border-white/15" : "text-[#435e53] border-[#d2e0d9]"
              }`}
            >
              {clockText}
            </span>
          )}
        </div>

        <nav
          aria-label="Navigasi Akun dan Admin"
          className="flex flex-wrap items-center gap-2 sm:gap-2.5 text-[13.5px] font-medium"
        >
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => handleSwitchTab("launcher")}
                className={`h-10 px-3.5 rounded-[10px] inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  activeTab === "launcher"
                    ? isDark
                      ? "bg-[#113527] text-[#34d399] font-semibold"
                      : "bg-[#ecfdf5] text-[#065f46] font-semibold"
                    : isDark
                    ? "text-[#b5cfc3] hover:text-white"
                    : "text-[#435e53] hover:text-[#06241a]"
                }`}
              >
                <AppWindow aria-hidden="true" className="w-4 h-4" />
                <span>Layanan</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchTab("apps")}
                className={`h-10 px-3.5 rounded-[10px] inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  activeTab === "apps"
                    ? isDark
                      ? "bg-[#113527] text-[#34d399] font-semibold"
                      : "bg-[#ecfdf5] text-[#065f46] font-semibold"
                    : isDark
                    ? "text-[#b5cfc3] hover:text-white"
                    : "text-[#435e53] hover:text-[#06241a]"
                }`}
              >
                <Layers aria-hidden="true" className="w-4 h-4" />
                <span>Kelola Aplikasi</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchTab("users")}
                className={`h-10 px-3.5 rounded-[10px] inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  activeTab === "users"
                    ? isDark
                      ? "bg-[#113527] text-[#34d399] font-semibold"
                      : "bg-[#ecfdf5] text-[#065f46] font-semibold"
                    : isDark
                    ? "text-[#b5cfc3] hover:text-white"
                    : "text-[#435e53] hover:text-[#06241a]"
                }`}
              >
                <Users aria-hidden="true" className="w-4 h-4" />
                <span>Kelola Akun</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchTab("logs")}
                className={`h-10 px-3.5 rounded-[10px] inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  activeTab === "logs"
                    ? isDark
                      ? "bg-[#113527] text-[#34d399] font-semibold"
                      : "bg-[#ecfdf5] text-[#065f46] font-semibold"
                    : isDark
                    ? "text-[#b5cfc3] hover:text-white"
                    : "text-[#435e53] hover:text-[#06241a]"
                }`}
              >
                <ScrollText aria-hidden="true" className="w-4 h-4" />
                <span>Log Aktivitas</span>
              </button>
            </>
          )}

          {/* Working Light / Dark Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Beralih ke tema terang" : "Beralih ke tema gelap"}
            aria-pressed={isDark}
            className={`h-10 px-3 rounded-[10px] border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              isDark
                ? "border-[#1d4434] bg-[#082017] text-[#d6e8de] hover:border-[#34d399]"
                : "border-[#cbd9d2] bg-white text-[#183328] hover:border-[#047857]"
            }`}
          >
            {isDark ? (
              <>
                <Sun aria-hidden="true" className="w-4 h-4 text-[#fde68a]" />
                <span className="hidden sm:inline">Terang</span>
              </>
            ) : (
              <>
                <Moon aria-hidden="true" className="w-4 h-4 text-[#065f46]" />
                <span className="hidden sm:inline">Gelap</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setPwdMsg(null);
              setShowCurrentPassword(false);
              setShowNewPassword(false);
              setPasswordModal(true);
            }}
            className={`h-10 px-3.5 rounded-[10px] inline-flex items-center gap-2 transition-colors cursor-pointer ${
              isDark
                ? "text-[#cfe3d8] hover:text-white hover:bg-white/5"
                : "text-[#183328] hover:bg-[#f2f7f4]"
            }`}
          >
            <KeyRound aria-hidden="true" className="w-4 h-4" />
            <span>Ganti Sandi</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className={`h-10 px-3.5 rounded-[10px] inline-flex items-center gap-2 transition-colors cursor-pointer ${
              isDark
                ? "text-[#fca5a5] hover:bg-[#7f1d1d]/30"
                : "text-[#991b1b] hover:bg-[#fef2f2]"
            }`}
          >
            <LogOut aria-hidden="true" className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </nav>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-8 sm:py-10">
        {/* TAB 1: LAUNCHER */}
        {activeTab === "launcher" && (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-8 lg:gap-10 items-start">
            {/* Left Main Workspace */}
            <div className="space-y-7 min-w-0">
              {/* Large Display Greeting matching /login */}
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-[32px] sm:text-[40px] lg:text-[44px] font-bold tracking-tight leading-[1.1]">
                    Selamat datang, {firstName}
                  </h1>
                  <p className={`mt-2 text-[15px] sm:text-[16px] leading-relaxed ${mutedTextClass}`}>
                    {visibleClients.length > 0
                      ? `${visibleClients.length} layanan aktif tersedia untuk akun ${user.accountType} Anda.`
                      : `Belum ada layanan yang dibuka untuk role ${user.accountType}.`}
                  </p>
                </div>

                {/* Underline / Clean Search Bar matching /login voice */}
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className={`w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none ${
                      isDark ? "text-[#7fa392]" : "text-[#4a665a]"
                    }`}
                  />
                  <input
                    type="search"
                    aria-label="Cari layanan atau aplikasi SRE"
                    placeholder="Cari layanan atau aplikasi SRE UPNVJT..."
                    value={appSearch}
                    onChange={(e) => setAppSearch(e.target.value)}
                    className={`w-full h-[52px] pl-12 pr-11 rounded-[12px] border text-[15px] transition-colors focus:outline-none ${
                      isDark
                        ? "bg-[#082017] border-[#1d4434] text-white placeholder:text-[#7fa392] focus:border-[#34d399]"
                        : "bg-[#f8fbf9] border-[#cbd9d2] text-[#06241a] placeholder:text-[#5c7469] focus:bg-white focus:border-[#047857]"
                    }`}
                  />
                  {appSearch && (
                    <button
                      type="button"
                      onClick={() => setAppSearch("")}
                      aria-label="Hapus pencarian"
                      className={`absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full cursor-pointer ${
                        isDark
                          ? "text-[#9ec0b0] hover:bg-white/10"
                          : "text-[#4a665a] hover:bg-[#ecfdf5]"
                      }`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Filter Tabs + App Launcher Cards */}
              <div className="space-y-5">
                <div
                  className={`flex flex-wrap items-center justify-between gap-3 text-[14px] border-b pb-3 ${
                    isDark ? "border-white/10" : "border-[#dce7e1]"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-6">
                    {[
                      { id: "ALL", label: "Semua Layanan" },
                      { id: "RECENT", label: `Terakhir Dibuka (${recentValidCount})` },
                      { id: "GENERAL", label: "Umum" },
                      { id: "RESTRICTED", label: "Khusus Role" },
                    ].map((f) => {
                      const active = appFilter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setAppFilter(f.id)}
                          className={`pb-3 -mb-[13px] border-b-2 transition-colors cursor-pointer ${
                            active
                              ? isDark
                                ? "text-white font-semibold border-[#34d399]"
                                : "text-[#06241a] font-semibold border-[#047857]"
                              : isDark
                              ? "text-[#8eb0a0] hover:text-white border-transparent"
                              : "text-[#435e53] hover:text-[#06241a] border-transparent"
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>

                  {appFilter === "RECENT" && recentValidCount > 0 && (
                    <button
                      type="button"
                      onClick={clearRecentApps}
                      className={`text-[13px] underline underline-offset-4 cursor-pointer ${
                        isDark
                          ? "text-[#9ec0b0] hover:text-[#fca5a5]"
                          : "text-[#435e53] hover:text-[#991b1b]"
                      }`}
                    >
                      Hapus riwayat
                    </button>
                  )}
                </div>

                {displayedLauncherApps.length === 0 ? (
                  <div className={`p-8 rounded-[16px] border text-center text-[14px] ${cardClass} ${mutedTextClass}`}>
                    {appFilter === "RECENT"
                      ? "Belum ada layanan yang dibuka baru-baru ini."
                      : visibleClients.length === 0
                      ? `Belum ada aplikasi yang diizinkan untuk role ${user.accountType}.`
                      : "Tidak ada layanan yang cocok dengan pencarian Anda."}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {displayedLauncherApps.map((app) => {
                      const { Icon } = getAppVisual(app);
                      return (
                        <a
                          key={app.id}
                          href={app.launchUrl}
                          onClick={() => recordRecentApp(app.clientId)}
                          className={`group p-5 rounded-[16px] border transition-colors flex items-start gap-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] ${
                            isDark
                              ? "bg-[#082017] hover:bg-[#0c2b1f] border-[#173d2e] hover:border-[#34d399]/70"
                              : "bg-white hover:bg-[#f6fbf8] border-[#d3e0d8] hover:border-[#047857]"
                          }`}
                        >
                          <div
                            className={`w-12 h-12 rounded-[13px] shrink-0 flex items-center justify-center ${
                              isDark
                                ? "bg-[#113527] text-[#34d399]"
                                : "bg-[#ecfdf5] text-[#047857]"
                            }`}
                          >
                            <Icon aria-hidden="true" className="w-6 h-6" />
                          </div>

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <span
                                className={`font-display text-[17px] font-bold leading-snug transition-colors ${
                                  isDark
                                    ? "text-white group-hover:text-[#34d399]"
                                    : "text-[#06241a] group-hover:text-[#047857]"
                                }`}
                              >
                                {app.name}
                              </span>
                              <ArrowUpRight
                                aria-hidden="true"
                                className={`w-4 h-4 shrink-0 mt-1 transition-colors ${
                                  isDark
                                    ? "text-[#769a89] group-hover:text-[#34d399]"
                                    : "text-[#5c7469] group-hover:text-[#047857]"
                                }`}
                              />
                            </div>

                            <p className={`text-[14px] leading-relaxed line-clamp-2 ${mutedTextClass}`}>
                              {app.description || "Masuk otomatis dengan akun terpusat SRE UPNVJT."}
                            </p>

                            <div className="pt-1 flex items-center justify-between gap-2 flex-wrap">
                              <span
                                className={`text-[12px] font-mono ${
                                  isDark ? "text-[#769a89]" : "text-[#5c7469]"
                                }`}
                              >
                                {app.clientId}
                              </span>
                              {isAdmin && (
                                <RoleBadges
                                  allowedAccountTypes={app.allowedAccountTypes}
                                  isDark={isDark}
                                />
                              )}
                            </div>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right Sidebar: Kinetic Energy Wave Banner + Account Card matching /login */}
            <aside className="space-y-5">
              {/* Signature Kinetic Wave Visual Card (connects 1:1 with /login's right panel) */}
              <div className="relative h-44 rounded-[22px] overflow-hidden bg-[#031610] border border-[#173d2e]">
                <Image
                  src="/images/sre-energy-wave.jpg"
                  alt="Visual gelombang energi baru terbarukan SRE UPNVJT"
                  fill
                  sizes="(min-width: 1024px) 340px, 100vw"
                  className="object-cover object-center"
                />
                <div className="sso-art-scrim absolute inset-0" aria-hidden="true" />
                <div className="relative z-10 h-full p-5 flex flex-col justify-between">
                  <span
                    className={`self-start px-2.5 py-1 rounded-[7px] border text-[11px] font-bold uppercase tracking-wider bg-[#031610]/70 text-[#d1fae5] border-[#34d399]/35`}
                  >
                    {user.accountType}
                  </span>
                  <div>
                    <div className="font-display text-[19px] font-bold text-white leading-tight truncate">
                      {user.name}
                    </div>
                    <div className="text-[13px] text-[#d1fae5]/90 truncate mt-0.5">
                      {user.email}
                    </div>
                  </div>
                </div>
              </div>

              {/* Account Details Card */}
              <div className={`p-5 rounded-[18px] border space-y-3 ${cardClass}`}>
                <h2 className="font-display text-[16px] font-bold">Informasi Akun</h2>
                <p className={`text-[13.5px] leading-relaxed ${mutedTextClass}`}>
                  {roleMeta.desc}
                </p>
                {user.npm && (
                  <div className={`text-[13px] font-mono ${mutedTextClass}`}>
                    NPM: {user.npm}
                  </div>
                )}
                <div
                  className={`pt-3 border-t space-y-2.5 ${
                    isDark ? "border-[#173d2e]" : "border-[#dce7e1]"
                  }`}
                >
                  <div
                    className={`flex items-center gap-2 text-[13px] font-medium ${
                      isDark ? "text-[#34d399]" : "text-[#047857]"
                    }`}
                  >
                    <ShieldCheck aria-hidden="true" className="w-4 h-4 shrink-0" />
                    <span>Sesi masuk aktif</span>
                  </div>
                  <button
                    type="button"
                    disabled={loggingOutAll}
                    onClick={handleLogoutAllDevices}
                    className={`w-full h-9 rounded-[9px] border text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 ${
                      isDark
                        ? "border-[#7f1d1d] bg-[#1f1214] hover:bg-[#2d181b] text-[#fca5a5]"
                        : "border-[#fecaca] bg-[#fef2f2] hover:bg-[#fee2e2] text-[#991b1b]"
                    }`}
                  >
                    <LogOut aria-hidden="true" className="w-3.5 h-3.5" />
                    <span>
                      {loggingOutAll ? "Mencabut sesi..." : "Keluar dari Semua Perangkat"}
                    </span>
                  </button>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* TAB 2: ADMIN MANAGE APPS & ROLE ACCESS */}
        {isAdmin && activeTab === "apps" && (
          <section className="grid grid-cols-1 lg:grid-cols-[minmax(340px,430px)_1fr] gap-7 items-start">
            <div className={`p-6 rounded-[18px] border space-y-5 ${cardClass}`}>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[19px] font-bold">
                  {editingClient ? `Edit: ${editingClient.name}` : "Tambah Layanan Baru"}
                </h2>
                {editingClient && (
                  <button
                    type="button"
                    onClick={resetAppForm}
                    className={`text-[13.5px] underline cursor-pointer ${mutedTextClass}`}
                  >
                    Batal
                  </button>
                )}
              </div>

              {createdSecret && (
                <div
                  className={`p-4 rounded-[12px] border space-y-2 text-[13px] ${
                    isDark
                      ? "bg-[#0f2f23] border-[#34d399] text-white"
                      : "bg-[#ecfdf5] border-[#047857] text-[#06241a]"
                  }`}
                >
                  <div className={`font-bold ${isDark ? "text-[#34d399]" : "text-[#065f46]"}`}>
                    Simpan Client Secret sekarang (hanya muncul sekali):
                  </div>
                  <div className="font-mono break-all">
                    SSO_CLIENT_ID=&quot;{createdSecret.clientId}&quot;
                    <br />
                    SSO_CLIENT_SECRET=&quot;{createdSecret.secret}&quot;
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `SSO_CLIENT_ID="${createdSecret.clientId}"\nSSO_CLIENT_SECRET="${createdSecret.secret}"`
                      );
                      setCopiedSecret(true);
                      setTimeout(() => setCopiedSecret(false), 2000);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] font-bold cursor-pointer ${primaryBtnClass}`}
                  >
                    {copiedSecret ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedSecret ? "Tersalin" : "Salin Env"}</span>
                  </button>
                </div>
              )}

              <form onSubmit={handleSaveClient} className="space-y-4 text-[14px]">
                <div>
                  <label className="block font-semibold mb-1.5 text-[13px]">Nama Layanan</label>
                  <input
                    type="text"
                    required
                    placeholder="mis. Shortlink SRE"
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                    className={`w-full h-11 px-3.5 rounded-[10px] border focus:outline-none ${inputClass}`}
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1.5 text-[13px]">Client ID</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingClient)}
                    placeholder="mis. sre-shortlink"
                    value={appClientId}
                    onChange={(e) => setAppClientId(e.target.value)}
                    className={`w-full h-11 px-3.5 rounded-[10px] border focus:outline-none font-mono disabled:opacity-50 ${inputClass}`}
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1.5 text-[13px]">Launch URL</label>
                  <input
                    type="url"
                    required
                    placeholder="https://link.sreupnjatim.com/api/auth/signin/sre-sso"
                    value={appLaunchUrl}
                    onChange={(e) => setAppLaunchUrl(e.target.value)}
                    className={`w-full h-11 px-3.5 rounded-[10px] border focus:outline-none ${inputClass}`}
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1.5 text-[13px]">
                    Redirect URI (pisahkan baris baru jika lebih dari 1)
                  </label>
                  <textarea
                    required
                    rows={2}
                    placeholder="https://link.sreupnjatim.com/api/auth/callback/sre-sso"
                    value={appRedirectUris}
                    onChange={(e) => setAppRedirectUris(e.target.value)}
                    className={`w-full p-3.5 rounded-[10px] border focus:outline-none resize-y ${inputClass}`}
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1.5 text-[13px]">Deskripsi Singkat</label>
                  <input
                    type="text"
                    placeholder="Pemendek tautan internal pengurus SRE"
                    value={appDescription}
                    onChange={(e) => setAppDescription(e.target.value)}
                    className={`w-full h-11 px-3.5 rounded-[10px] border focus:outline-none ${inputClass}`}
                  />
                </div>

                <div className="pt-1">
                  <label className="block font-semibold mb-2 text-[13px]">Role yang Diizinkan</label>
                  <RoleCheckboxGroup
                    selected={appAllowedRoles}
                    onChange={setAppAllowedRoles}
                    isDark={isDark}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-5 pt-1 text-[13.5px]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={appShowInLauncher}
                      onChange={(e) => setAppShowInLauncher(e.target.checked)}
                      className="accent-[#047857] w-4 h-4"
                    />
                    <span>Tampil di Launcher</span>
                  </label>

                  {editingClient && (
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={appIsActive}
                        onChange={(e) => setAppIsActive(e.target.checked)}
                        className="accent-[#047857] w-4 h-4"
                      />
                      <span>Aktif</span>
                    </label>
                  )}
                </div>

                {appMsg && (
                  <p
                    className={`text-[13.5px] font-semibold ${
                      appMsg.type === "ok"
                        ? isDark
                          ? "text-[#34d399]"
                          : "text-[#047857]"
                        : isDark
                        ? "text-[#fca5a5]"
                        : "text-[#991b1b]"
                    }`}
                  >
                    {appMsg.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className={`w-full h-11 rounded-[10px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors ${primaryBtnClass}`}
                >
                  {editingClient ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>
                    {saving
                      ? "Menyimpan..."
                      : editingClient
                      ? "Simpan Perubahan"
                      : "Tambah Layanan"}
                  </span>
                </button>
              </form>
            </div>

            <div className="space-y-3.5">
              {allClients.length === 0 ? (
                <div className={`p-8 rounded-[16px] border text-center text-[14px] ${cardClass} ${mutedTextClass}`}>
                  Belum ada aplikasi terdaftar.
                </div>
              ) : (
                allClients.map((c) => (
                  <div
                    key={c.id}
                    className={`p-5 rounded-[16px] border transition-colors ${cardClass} ${
                      editingClient?.id === c.id
                        ? isDark
                          ? "!border-[#34d399]"
                          : "!border-[#047857]"
                        : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-[17px] font-bold">{c.name}</span>
                          {c.isActive === false && (
                            <span className="px-2 py-0.5 rounded-[6px] bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] text-[11px] font-bold">
                              Nonaktif
                            </span>
                          )}
                          {!c.showInLauncher && (
                            <span
                              className={`px-2 py-0.5 rounded-[6px] border text-[11px] font-semibold ${
                                isDark
                                  ? "bg-[#132920] border-[#2f5244] text-[#9ec0b0]"
                                  : "bg-[#f2f7f4] border-[#cbd9d2] text-[#435e53]"
                              }`}
                            >
                              Disembunyikan
                            </span>
                          )}
                        </div>
                        <div className={`text-[13px] font-mono break-all ${mutedTextClass}`}>{c.clientId}</div>
                        <div className={`text-[13px] break-all ${mutedTextClass}`}>{c.launchUrl}</div>
                        <div className="pt-1.5">
                          <RoleBadges allowedAccountTypes={c.allowedAccountTypes} isDark={isDark} />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleRotateClientSecret(c)}
                          title="Putar Client Secret"
                          className={`h-9 px-3 rounded-[8px] border text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                            isDark
                              ? "border-[#2f5244] bg-[#0d2a1f] hover:bg-[#133829] text-[#fde68a]"
                              : "border-[#cbd9d2] bg-white hover:bg-[#fefce8] text-[#92400e]"
                          }`}
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Putar Secret</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditClient(c)}
                          aria-label={`Edit ${c.name}`}
                          className={`h-9 px-3 rounded-[8px] border text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                            isDark
                              ? "border-[#2f5244] bg-[#0f2f23] hover:bg-[#164131] text-[#34d399]"
                              : "border-[#cbd9d2] bg-white hover:bg-[#ecfdf5] text-[#065f46]"
                          }`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClient(c)}
                          aria-label={`Hapus ${c.name}`}
                          className={`h-9 w-9 rounded-[8px] border inline-flex items-center justify-center cursor-pointer ${
                            isDark
                              ? "border-[#7f1d1d] bg-[#1f1214] hover:bg-[#2d181b] text-[#fca5a5]"
                              : "border-[#fecaca] bg-[#fef2f2] hover:bg-[#fee2e2] text-[#991b1b]"
                          }`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* TAB 3: ADMIN MANAGE USERS & ROLES */}
        {isAdmin && activeTab === "users" && (
          <section className="space-y-6">
            <form
              onSubmit={handleCreateSsoUser}
              className={`p-6 rounded-[18px] border space-y-4 ${cardClass}`}
            >
              <h2 className="font-display text-[19px] font-bold">Tambah Akun SSO Baru</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-[14px]">
                <input
                  type="text"
                  required
                  placeholder="Nama Lengkap"
                  value={uName}
                  onChange={(e) => setUName(e.target.value)}
                  className={`h-11 px-3.5 rounded-[10px] border focus:outline-none ${inputClass}`}
                />
                <input
                  type="email"
                  required
                  placeholder="Email"
                  value={uEmail}
                  onChange={(e) => setUEmail(e.target.value)}
                  className={`h-11 px-3.5 rounded-[10px] border focus:outline-none ${inputClass}`}
                />
                <input
                  type="text"
                  placeholder="NPM (opsional)"
                  value={uNpm}
                  onChange={(e) => setUNpm(e.target.value)}
                  className={`h-11 px-3.5 rounded-[10px] border focus:outline-none ${inputClass}`}
                />
                <select
                  value={uRole}
                  onChange={(e) => setURole(e.target.value)}
                  aria-label="Pilih Role Akun"
                  className={`h-11 px-3.5 rounded-[10px] border focus:outline-none ${inputClass}`}
                >
                  {SSO_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <div className="relative">
                  <input
                    type={showUPassword ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder="Password (min. 6 karakter)"
                    value={uPassword}
                    onChange={(e) => setUPassword(e.target.value)}
                    className={`w-full h-11 pl-3.5 pr-11 rounded-[10px] border focus:outline-none ${inputClass}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowUPassword((p) => !p)}
                    aria-label={showUPassword ? "Sembunyikan password" : "Tampilkan password"}
                    className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 cursor-pointer ${mutedTextClass}`}
                  >
                    {showUPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className={`h-11 rounded-[10px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors ${primaryBtnClass}`}
                >
                  <Plus className="w-4 h-4" />
                  <span>{saving ? "Menyimpan..." : "Tambah Akun"}</span>
                </button>
              </div>

              {userMsg && (
                <p
                  className={`text-[13.5px] font-semibold ${
                    userMsg.type === "ok"
                      ? isDark
                        ? "text-[#34d399]"
                        : "text-[#047857]"
                      : isDark
                      ? "text-[#fca5a5]"
                      : "text-[#991b1b]"
                  }`}
                >
                  {userMsg.text}
                </p>
              )}
            </form>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {["ALL", ...SSO_ROLES].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`px-3.5 py-2 rounded-[10px] text-[12.5px] font-semibold border transition-colors cursor-pointer ${
                      roleFilter === r
                        ? primaryBtnClass + " border-transparent"
                        : isDark
                        ? "bg-[#082017] text-[#9ec0b0] border-[#173d2e] hover:border-[#34d399]/60"
                        : "bg-white text-[#435e53] border-[#cbd9d2] hover:border-[#047857]"
                    }`}
                  >
                    {r === "ALL" ? "Semua" : r} ({roleCounts[r] ?? 0})
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-80">
                <Search
                  aria-hidden="true"
                  className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${mutedTextClass}`}
                />
                <input
                  type="text"
                  placeholder="Cari nama, email, NPM..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className={`w-full h-11 pl-10 pr-3.5 rounded-[10px] border focus:outline-none text-[14px] ${inputClass}`}
                />
              </div>
            </div>

            <div className={`rounded-[16px] border overflow-hidden ${cardClass}`}>
              {!usersLoaded ? (
                <div className={`p-8 text-center text-[14px] ${mutedTextClass}`}>Memuat daftar akun...</div>
              ) : filteredUsers.length === 0 ? (
                <div className={`p-8 text-center text-[14px] ${mutedTextClass}`}>
                  Tidak ada akun yang cocok dengan filter.
                </div>
              ) : (
                <div
                  className={`divide-y max-h-[540px] overflow-y-auto ${
                    isDark ? "divide-[#143528]" : "divide-[#dce7e1]"
                  }`}
                >
                  {filteredUsers.map((u) => (
                    <div
                      key={u.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[14px]"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-semibold truncate">
                          {u.name}
                          {u.id === user.id && (
                            <span
                              className={`ml-2 text-[12px] font-semibold ${
                                isDark ? "text-[#34d399]" : "text-[#047857]"
                              }`}
                            >
                              (Anda)
                            </span>
                          )}
                        </div>
                        <div className={`text-[13px] truncate ${mutedTextClass}`}>
                          {u.email}
                          {u.npm ? ` · NPM ${u.npm}` : ""}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={u.isSuperAdmin && !user.isSuperAdmin}
                          onClick={() => {
                            setResetTargetUser(u);
                            setAdminNewPassword("");
                            setShowAdminNewPwd(false);
                          }}
                          className={`h-9 px-3 rounded-[8px] border text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            isDark
                              ? "border-[#2f5244] bg-[#0d2a1f] hover:bg-[#133829] text-[#d8f3e5]"
                              : "border-[#cbd9d2] bg-white hover:bg-[#ecfdf5] text-[#06241a]"
                          }`}
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Reset Sandi</span>
                        </button>

                        <select
                          aria-label={`Ubah role untuk ${u.name}`}
                          value={u.accountType}
                          disabled={u.id === user.id || (u.isSuperAdmin && !user.isSuperAdmin)}
                          onChange={(e) => handleUpdateUserRole(u, e.target.value)}
                          className={`h-9 px-3 rounded-[8px] border text-[12.5px] font-semibold focus:outline-none disabled:opacity-50 ${inputClass}`}
                        >
                          {SSO_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          disabled={u.id === user.id || (u.isSuperAdmin && !user.isSuperAdmin)}
                          onClick={() => handleToggleUserActive(u)}
                          className={`h-9 px-3.5 rounded-[8px] text-[12.5px] font-semibold border cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            u.isActive
                              ? isDark
                                ? "bg-[#0f2f23] text-[#34d399] border-[#4e7a66]"
                                : "bg-[#ecfdf5] text-[#065f46] border-[#10b981]/50"
                              : isDark
                              ? "bg-[#1f1214] text-[#fca5a5] border-[#7f1d1d]"
                              : "bg-[#fef2f2] text-[#991b1b] border-[#fecaca]"
                          }`}
                        >
                          {u.isActive ? "Aktif" : "Nonaktif"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 4: ADMIN LOGIN & AUDIT LOGS */}
        {isAdmin && activeTab === "logs" && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {["ALL", "SUCCESS", "FAILED", "PWD_FAILED"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setLogStatusFilter(st)}
                    className={`px-3.5 py-2 rounded-[10px] text-[12.5px] font-semibold border transition-colors cursor-pointer ${
                      logStatusFilter === st
                        ? primaryBtnClass + " border-transparent"
                        : isDark
                        ? "bg-[#082017] text-[#9ec0b0] border-[#173d2e] hover:border-[#34d399]/60"
                        : "bg-white text-[#435e53] border-[#cbd9d2] hover:border-[#047857]"
                    }`}
                  >
                    {st === "ALL" ? "Semua Status" : st}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={loadLogs}
                  className={`px-3.5 py-2 rounded-[10px] text-[12.5px] font-semibold border inline-flex items-center gap-1.5 cursor-pointer ${
                    isDark
                      ? "bg-[#082017] text-[#d8f3e5] border-[#173d2e] hover:border-[#34d399]"
                      : "bg-white text-[#06241a] border-[#cbd9d2] hover:border-[#047857]"
                  }`}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Muat Ulang</span>
                </button>
              </div>

              <div className="relative w-full sm:w-80">
                <Search
                  aria-hidden="true"
                  className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${mutedTextClass}`}
                />
                <input
                  type="text"
                  placeholder="Cari email atau IP..."
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  className={`w-full h-11 pl-10 pr-3.5 rounded-[10px] border focus:outline-none text-[14px] ${inputClass}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Login Activity */}
              <div className={`rounded-[16px] border overflow-hidden ${cardClass}`}>
                <div
                  className={`px-5 py-4 border-b flex items-center justify-between ${
                    isDark ? "border-[#143528]" : "border-[#dce7e1]"
                  }`}
                >
                  <h2 className="font-display text-[17px] font-bold">Log Aktivitas Login</h2>
                  <span className={`text-[12.5px] ${mutedTextClass}`}>100 terbaru</span>
                </div>

                {!logsLoaded ? (
                  <div className={`p-8 text-center text-[14px] ${mutedTextClass}`}>Memuat log login...</div>
                ) : (
                  <div
                    className={`divide-y max-h-[520px] overflow-y-auto ${
                      isDark ? "divide-[#143528]" : "divide-[#dce7e1]"
                    }`}
                  >
                    {loginLogs
                      .filter((l) => logStatusFilter === "ALL" || l.status === logStatusFilter)
                      .filter((l) => {
                        const q = logSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          (l.email || "").toLowerCase().includes(q) ||
                          (l.ipAddress || "").toLowerCase().includes(q)
                        );
                      })
                      .map((l) => (
                        <div key={l.id} className="p-4 flex items-start justify-between gap-3 text-[13px]">
                          <div className="min-w-0 space-y-0.5">
                            <div className="font-semibold truncate">{l.email}</div>
                            <div className={`text-[12px] ${mutedTextClass}`}>
                              {l.ipAddress ? `IP ${l.ipAddress}` : "IP tidak tercatat"} ·{" "}
                              {new Date(l.createdAt).toLocaleString("id-ID")}
                            </div>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-[6px] border text-[11px] font-bold shrink-0 ${
                              l.status === "SUCCESS"
                                ? isDark
                                  ? "bg-[#0f2f23] text-[#34d399] border-[#4e7a66]"
                                  : "bg-[#ecfdf5] text-[#065f46] border-[#10b981]/50"
                                : isDark
                                ? "bg-[#1f1214] text-[#fca5a5] border-[#7f1d1d]"
                                : "bg-[#fef2f2] text-[#991b1b] border-[#fecaca]"
                            }`}
                          >
                            {l.status}
                          </span>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Admin Audit Log */}
              <div className={`rounded-[16px] border overflow-hidden ${cardClass}`}>
                <div
                  className={`px-5 py-4 border-b flex items-center justify-between ${
                    isDark ? "border-[#143528]" : "border-[#dce7e1]"
                  }`}
                >
                  <h2 className="font-display text-[17px] font-bold">Audit Perubahan Admin</h2>
                  <span className={`text-[12.5px] ${mutedTextClass}`}>60 terbaru</span>
                </div>

                {!logsLoaded ? (
                  <div className={`p-8 text-center text-[14px] ${mutedTextClass}`}>Memuat log audit...</div>
                ) : auditLogs.length === 0 ? (
                  <div className={`p-8 text-center text-[14px] ${mutedTextClass}`}>
                    Belum ada aktivitas perubahan admin tercatat.
                  </div>
                ) : (
                  <div
                    className={`divide-y max-h-[520px] overflow-y-auto ${
                      isDark ? "divide-[#143528]" : "divide-[#dce7e1]"
                    }`}
                  >
                    {auditLogs.map((a) => (
                      <div key={a.id} className="p-4 space-y-1 text-[13px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold">{a.action}</span>
                          <span className={`text-[12px] font-mono ${mutedTextClass}`}>
                            {a.targetType}
                          </span>
                        </div>
                        <div className={`text-[12.5px] truncate ${mutedTextClass}`}>
                          Oleh: {a.actorEmail} {a.targetId ? `→ ${a.targetId}` : ""}
                        </div>
                        <div className={`text-[11.5px] ${mutedTextClass}`}>
                          {new Date(a.createdAt).toLocaleString("id-ID")}
                          {a.ipAddress ? ` · IP ${a.ipAddress}` : ""}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Admin Reset User Password Modal */}
      {resetTargetUser && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
        >
          <div className={`w-full max-w-md border rounded-[18px] p-6 space-y-4 ${cardClass}`}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[19px] font-bold">Reset Kata Sandi Akun</h3>
              <button
                type="button"
                onClick={() => setResetTargetUser(null)}
                aria-label="Tutup modal reset sandi"
                className={`p-1.5 cursor-pointer ${mutedTextClass}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className={`text-[13.5px] ${mutedTextClass}`}>
              Atur kata sandi baru untuk <strong>{resetTargetUser.name}</strong> ({resetTargetUser.email}).
            </p>
            <form onSubmit={handleAdminResetPassword} className="space-y-4 text-[14px]">
              <div className="relative">
                <input
                  type={showAdminNewPwd ? "text" : "password"}
                  required
                  minLength={6}
                  placeholder="Kata sandi baru (min. 6 karakter)"
                  value={adminNewPassword}
                  onChange={(e) => setAdminNewPassword(e.target.value)}
                  className={`w-full h-11 pl-3.5 pr-11 rounded-[10px] border focus:outline-none ${inputClass}`}
                />
                <button
                  type="button"
                  onClick={() => setShowAdminNewPwd((p) => !p)}
                  aria-label={showAdminNewPwd ? "Sembunyikan sandi" : "Tampilkan sandi"}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full cursor-pointer ${mutedTextClass}`}
                >
                  {showAdminNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <button
                type="submit"
                disabled={saving}
                className={`w-full h-11 rounded-[10px] text-[14px] font-semibold cursor-pointer disabled:opacity-60 transition-colors ${primaryBtnClass}`}
              >
                {saving ? "Menyimpan..." : "Simpan Kata Sandi Baru"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Change Password Modal (Escape-closable) */}
      {passwordModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
        >
          <div className={`w-full max-w-md border rounded-[18px] p-6 space-y-4 ${cardClass}`}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[19px] font-bold">Ganti Password Terpusat</h3>
              <button
                type="button"
                onClick={() => setPasswordModal(false)}
                aria-label="Tutup modal ganti password"
                className={`p-1.5 cursor-pointer ${mutedTextClass}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="space-y-4 text-[14px]">
              <div>
                <label className={`block text-[13px] font-semibold mb-1.5 ${mutedTextClass}`}>
                  Password Saat Ini
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className={`w-full h-11 pl-3.5 pr-11 rounded-[10px] border focus:outline-none ${inputClass}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword((prev) => !prev)}
                    aria-label={showCurrentPassword ? "Sembunyikan password saat ini" : "Tampilkan password saat ini"}
                    aria-pressed={showCurrentPassword}
                    className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full cursor-pointer ${mutedTextClass}`}
                  >
                    {showCurrentPassword ? (
                      <EyeOff aria-hidden="true" className="w-4 h-4" />
                    ) : (
                      <Eye aria-hidden="true" className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
              <div>
                <label className={`block text-[13px] font-semibold mb-1.5 ${mutedTextClass}`}>
                  Password Baru (min. 6 karakter)
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={`w-full h-11 pl-3.5 pr-11 rounded-[10px] border focus:outline-none ${inputClass}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? "Sembunyikan password baru" : "Tampilkan password baru"}
                    aria-pressed={showNewPassword}
                    className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full cursor-pointer ${mutedTextClass}`}
                  >
                    {showNewPassword ? (
                      <EyeOff aria-hidden="true" className="w-4 h-4" />
                    ) : (
                      <Eye aria-hidden="true" className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
              {pwdMsg && (
                <p
                  className={`text-[13.5px] font-semibold ${
                    pwdMsg.type === "ok"
                      ? isDark
                        ? "text-[#34d399]"
                        : "text-[#047857]"
                      : isDark
                      ? "text-[#fca5a5]"
                      : "text-[#991b1b]"
                  }`}
                >
                  {pwdMsg.text}
                </p>
              )}
              <button
                type="submit"
                disabled={saving}
                className={`w-full h-11 rounded-[10px] text-[14px] font-semibold cursor-pointer disabled:opacity-60 transition-colors ${primaryBtnClass}`}
              >
                {saving ? "Menyimpan..." : "Simpan Password Baru"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
