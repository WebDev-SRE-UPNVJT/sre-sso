"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  LogOut,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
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

function RoleCheckboxGroup({ selected, onChange }) {
  const isAll = selected.includes("ALL") || SSO_ROLES.every((r) => selected.includes(r));

  const toggleAll = () => {
    onChange(isAll ? ["OFFICER", "ADMIN"] : ["ALL"]);
  };

  const toggleRole = (role) => {
    const current = isAll ? [...SSO_ROLES] : [...selected];
    const next = current.includes(role)
      ? current.filter((r) => r !== role)
      : [...current, role];

    if (next.length === 0) return; // keep at least 1 role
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
          className={`px-3 py-1.5 rounded-[8px] text-[11px] font-bold border transition-colors cursor-pointer ${
            isAll
              ? "bg-[#34d399] text-[#07130e] border-[#34d399]"
              : "bg-[#07130e] text-[#98aea4] border-[#1f332a] hover:border-[#4e7a66]"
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
              className={`px-3 py-1.5 rounded-[8px] text-[11px] font-bold border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                checked
                  ? "bg-[#152921] text-[#34d399] border-[#34d399]/70"
                  : "bg-[#07130e] text-[#7a9488] border-[#1f332a] hover:border-[#4e7a66]"
              }`}
            >
              <span
                className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center ${
                  checked ? "bg-[#34d399] border-[#34d399] text-[#07130e]" : "border-[#4e665a]"
                }`}
              >
                {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
              </span>
              <span>{role}</span>
            </button>
          );
        })}
      </div>
      <p className="text-[11px] text-[#8ba599]">
        Contoh: matikan <strong>MEMBER</strong> untuk layanan internal seperti Shortlink agar tidak tampil di dashboard member.
      </p>
    </div>
  );
}

function RoleBadges({ allowedAccountTypes }) {
  const roles = normalizeAllowedRoles(allowedAccountTypes);
  if (roles.includes("ALL")) {
    return (
      <span className="px-2 py-0.5 rounded-[6px] bg-[#152921] border border-[#2f5244] text-[#9be8c7] text-[10px] font-bold uppercase tracking-wide">
        Semua Role
      </span>
    );
  }
  return (
    <div className="flex flex-wrap gap-1">
      {roles.map((r) => (
        <span
          key={r}
          className={`px-2 py-0.5 rounded-[6px] border text-[10px] font-bold uppercase tracking-wide ${
            ROLE_META[r]?.badgeClass || "bg-[#152921] text-[#34d399] border-[#4e7a66]"
          }`}
        >
          {r}
        </span>
      ))}
    </div>
  );
}

export default function LauncherClient({ user, initialClients, initialAllClients }) {
  const isAdmin = Boolean(user.isAdmin || user.isSuperAdmin || user.accountType === "ADMIN");

  const [activeTab, setActiveTab] = useState("launcher"); // 'launcher' | 'apps' | 'users'
  const [allClients, setAllClients] = useState(
    isAdmin ? initialAllClients || initialClients || [] : initialClients || []
  );

  // Password modal
  const [passwordModal, setPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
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

  const [saving, setSaving] = useState(false);

  const visibleClients = useMemo(() => {
    if (!isAdmin) return initialClients || [];
    return allClients
      .filter((c) => c.isActive !== false)
      .filter((c) => c.showInLauncher || isAdmin)
      .filter((c) => canAccessClient(user, c));
  }, [allClients, initialClients, isAdmin, user]);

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

  const handleSwitchTab = (tab) => {
    setActiveTab(tab);
    if (tab === "users" && !usersLoaded) {
      loadUsers();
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

  return (
    <div className="min-h-screen bg-[#07130e] text-white flex flex-col">
      {/* Top Header */}
      <header className="border-b border-[#1f332a] bg-[#0b1b14]/95 sticky top-0 z-30 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Image
              src="/images/sre-logo-white.webp"
              alt="SRE UPN Veteran Jawa Timur"
              width={1101}
              height={204}
              priority
              className="h-7 w-auto shrink-0"
            />
            <span className="hidden sm:inline-block h-5 w-px bg-[#1f332a]" aria-hidden="true" />
            <span className="hidden sm:inline text-xs font-semibold text-[#34d399] uppercase tracking-[0.14em]">
              SSO Portal
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPwdMsg(null);
                setPasswordModal(true);
              }}
              className="h-9 px-3 rounded-[10px] border border-[#1f332a] bg-[#07130e] hover:border-[#4e7a66] text-xs font-semibold text-[#e8ecc4] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <KeyRound aria-hidden="true" className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ganti Password</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="h-9 px-3 rounded-[10px] border border-[#7f1d1d] bg-[#1f1214] hover:bg-[#2d181b] text-xs font-bold text-[#fca5a5] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <LogOut aria-hidden="true" className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-9 space-y-7">
        {/* Account Summary Banner */}
        <section className="p-5 sm:p-6 rounded-[18px] bg-[#0b1b14] border border-[#1f332a] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2.5 py-0.5 rounded-[6px] border text-[10px] font-bold uppercase tracking-wider ${roleMeta.badgeClass}`}
              >
                {user.accountType}
              </span>
              {user.npm && (
                <span className="text-xs font-mono text-[#98aea4]">NPM: {user.npm}</span>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-white">
              {user.name}
            </h1>
            <p className="text-xs text-[#98aea4]">{user.email}</p>
          </div>

          <div className="text-xs text-[#d6e8de] bg-[#11241c] border border-[#1f332a] px-4 py-3 rounded-[12px] flex items-start gap-2.5 max-w-sm">
            <ShieldCheck aria-hidden="true" className="w-4 h-4 text-[#34d399] shrink-0 mt-0.5" />
            <span>{roleMeta.desc}</span>
          </div>
        </section>

        {/* Admin Navigation Tabs (Hidden for OFFICER & MEMBER) */}
        {isAdmin && (
          <nav
            aria-label="Navigasi Dashboard Admin"
            className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-[#1f332a]"
          >
            {[
              { id: "launcher", label: "Layanan", icon: ShieldCheck, count: visibleClients.length },
              { id: "apps", label: "Kelola Aplikasi & Akses", icon: Layers, count: allClients.length },
              { id: "users", label: "Kelola Akun & Role", icon: Users, count: usersLoaded ? ssoUsers.length : null },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSwitchTab(tab.id)}
                  className={`h-10 px-4 rounded-t-[10px] text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                    active
                      ? "text-[#34d399] border-[#34d399] bg-[#0b1b14]"
                      : "text-[#98aea4] border-transparent hover:text-white"
                  }`}
                >
                  <Icon aria-hidden="true" className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {tab.count !== null && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                        active ? "bg-[#152921] text-[#34d399]" : "bg-[#12221b] text-[#98aea4]"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}

        {/* TAB 1: LAUNCHER (Filtered by role) */}
        {activeTab === "launcher" && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-white">Layanan & Aplikasi SRE</h2>
              <span className="text-xs text-[#98aea4]">{visibleClients.length} layanan tersedia</span>
            </div>

            {visibleClients.length === 0 ? (
              <div className="p-10 rounded-[18px] border border-[#1f332a] bg-[#0b1b14] text-center text-sm text-[#98aea4]">
                Belum ada aplikasi terdaftar yang aktif untuk role {user.accountType}.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleClients.map((app) => (
                  <a
                    key={app.id}
                    href={app.launchUrl}
                    className="group p-5 rounded-[14px] bg-[#0b1b14] border border-[#1f332a] hover:border-[#34d399] flex flex-col justify-between gap-4 transition-colors"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-display text-base font-bold text-white group-hover:text-[#34d399] transition-colors">
                          {app.name}
                        </span>
                        <ExternalLink
                          aria-hidden="true"
                          className="w-4 h-4 text-[#98aea4] group-hover:text-[#34d399] shrink-0 mt-0.5"
                        />
                      </div>
                      <p className="text-xs text-[#98aea4] leading-relaxed">
                        {app.description || "Masuk otomatis dengan akun terpusat SRE UPNVJT."}
                      </p>
                      {isAdmin && (
                        <div className="pt-1 flex items-center gap-2 flex-wrap">
                          <RoleBadges allowedAccountTypes={app.allowedAccountTypes} />
                          {!app.showInLauncher && (
                            <span className="px-2 py-0.5 rounded-[6px] bg-[#1f1214] border border-[#7f1d1d] text-[#fca5a5] text-[10px] font-bold">
                              Tersembunyi
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#1f332a] flex items-center justify-between text-[11px] font-bold">
                      <span className="text-[#d6e8de] font-mono truncate pr-2">{app.clientId}</span>
                      <span className="text-[#34d399] shrink-0">Buka Layanan</span>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: ADMIN MANAGE APPS & ROLE ACCESS */}
        {isAdmin && activeTab === "apps" && (
          <section className="grid grid-cols-1 lg:grid-cols-[minmax(320px,420px)_1fr] gap-6 items-start">
            {/* Create / Edit Form */}
            <div className="p-5 sm:p-6 rounded-[18px] bg-[#0b1b14] border border-[#1f332a] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-white">
                  {editingClient ? `Edit: ${editingClient.name}` : "Tambah Layanan Baru"}
                </h2>
                {editingClient && (
                  <button
                    type="button"
                    onClick={resetAppForm}
                    className="text-xs text-[#98aea4] hover:text-white underline cursor-pointer"
                  >
                    Batal
                  </button>
                )}
              </div>

              {createdSecret && (
                <div className="p-4 rounded-[12px] bg-[#152921] border border-[#34d399] space-y-2 text-xs">
                  <div className="font-bold text-[#34d399]">
                    Simpan Client Secret sekarang (hanya muncul sekali):
                  </div>
                  <div className="font-mono text-white break-all">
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
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#34d399] text-[#07130e] font-bold cursor-pointer"
                  >
                    {copiedSecret ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedSecret ? "Tersalin" : "Salin Env"}</span>
                  </button>
                </div>
              )}

              <form onSubmit={handleSaveClient} className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-[#cfe3d8] font-semibold mb-1">Nama Layanan</label>
                  <input
                    type="text"
                    required
                    placeholder="mis. Shortlink SRE"
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                    className="w-full h-10 px-3 rounded-[10px] bg-[#07130e] border border-[#1f332a] focus:border-[#34d399] focus:outline-none text-white"
                  />
                </div>

                <div>
                  <label className="block text-[#cfe3d8] font-semibold mb-1">Client ID</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingClient)}
                    placeholder="mis. sre-shortlink"
                    value={appClientId}
                    onChange={(e) => setAppClientId(e.target.value)}
                    className="w-full h-10 px-3 rounded-[10px] bg-[#07130e] border border-[#1f332a] focus:border-[#34d399] focus:outline-none font-mono text-white disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block text-[#cfe3d8] font-semibold mb-1">Launch URL</label>
                  <input
                    type="url"
                    required
                    placeholder="https://link.sreupnjatim.com/api/auth/signin/sre-sso"
                    value={appLaunchUrl}
                    onChange={(e) => setAppLaunchUrl(e.target.value)}
                    className="w-full h-10 px-3 rounded-[10px] bg-[#07130e] border border-[#1f332a] focus:border-[#34d399] focus:outline-none text-white"
                  />
                </div>

                <div>
                  <label className="block text-[#cfe3d8] font-semibold mb-1">
                    Redirect URI (pisahkan dengan baris baru jika lebih dari 1)
                  </label>
                  <textarea
                    required
                    rows={2}
                    placeholder="https://link.sreupnjatim.com/api/auth/callback/sre-sso"
                    value={appRedirectUris}
                    onChange={(e) => setAppRedirectUris(e.target.value)}
                    className="w-full p-3 rounded-[10px] bg-[#07130e] border border-[#1f332a] focus:border-[#34d399] focus:outline-none text-white resize-y"
                  />
                </div>

                <div>
                  <label className="block text-[#cfe3d8] font-semibold mb-1">Deskripsi Singkat</label>
                  <input
                    type="text"
                    placeholder="Pemendek tautan internal pengurus SRE"
                    value={appDescription}
                    onChange={(e) => setAppDescription(e.target.value)}
                    className="w-full h-10 px-3 rounded-[10px] bg-[#07130e] border border-[#1f332a] focus:border-[#34d399] focus:outline-none text-white"
                  />
                </div>

                <div className="pt-1">
                  <label className="block text-[#cfe3d8] font-semibold mb-2">Role yang Diizinkan</label>
                  <RoleCheckboxGroup selected={appAllowedRoles} onChange={setAppAllowedRoles} />
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-[#d6e8de]">
                    <input
                      type="checkbox"
                      checked={appShowInLauncher}
                      onChange={(e) => setAppShowInLauncher(e.target.checked)}
                      className="accent-[#34d399] w-4 h-4"
                    />
                    <span>Tampil di Launcher</span>
                  </label>

                  {editingClient && (
                    <label className="inline-flex items-center gap-2 cursor-pointer text-[#d6e8de]">
                      <input
                        type="checkbox"
                        checked={appIsActive}
                        onChange={(e) => setAppIsActive(e.target.checked)}
                        className="accent-[#34d399] w-4 h-4"
                      />
                      <span>Aktif</span>
                    </label>
                  )}
                </div>

                {appMsg && (
                  <p className={`font-semibold ${appMsg.type === "ok" ? "text-[#34d399]" : "text-[#fca5a5]"}`}>
                    {appMsg.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full h-10 rounded-[10px] bg-[#34d399] hover:bg-[#10b981] text-[#07130e] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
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

            {/* Client List */}
            <div className="space-y-3">
              {allClients.length === 0 ? (
                <div className="p-8 rounded-[18px] bg-[#0b1b14] border border-[#1f332a] text-center text-xs text-[#98aea4]">
                  Belum ada aplikasi terdaftar.
                </div>
              ) : (
                allClients.map((c) => (
                  <div
                    key={c.id}
                    className={`p-4 sm:p-5 rounded-[14px] bg-[#0b1b14] border transition-colors ${
                      editingClient?.id === c.id ? "border-[#34d399]" : "border-[#1f332a]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-bold text-white">{c.name}</span>
                          {c.isActive === false && (
                            <span className="px-2 py-0.5 rounded-[5px] bg-[#1f1214] border border-[#7f1d1d] text-[#fca5a5] text-[10px] font-bold">
                              Nonaktif
                            </span>
                          )}
                          {!c.showInLauncher && (
                            <span className="px-2 py-0.5 rounded-[5px] bg-[#1a221f] border border-[#3a4f46] text-[#98aea4] text-[10px] font-bold">
                              Disembunyikan
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-[#98aea4] break-all">{c.clientId}</div>
                        <div className="text-[11px] text-[#7ea192] break-all">{c.launchUrl}</div>
                        <div className="pt-1">
                          <RoleBadges allowedAccountTypes={c.allowedAccountTypes} />
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditClient(c)}
                          aria-label={`Edit ${c.name}`}
                          className="h-8 px-2.5 rounded-[8px] border border-[#2f5244] bg-[#152921] hover:bg-[#1a342a] text-[#34d399] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClient(c)}
                          aria-label={`Hapus ${c.name}`}
                          className="h-8 w-8 rounded-[8px] border border-[#7f1d1d] bg-[#1f1214] hover:bg-[#2d181b] text-[#fca5a5] inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
          <section className="space-y-5">
            {/* Add user form */}
            <form
              onSubmit={handleCreateSsoUser}
              className="p-5 sm:p-6 rounded-[18px] bg-[#0b1b14] border border-[#1f332a] space-y-4"
            >
              <h2 className="font-display text-base font-bold text-white">Tambah Akun SSO Baru</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <input
                  type="text"
                  required
                  placeholder="Nama Lengkap"
                  value={uName}
                  onChange={(e) => setUName(e.target.value)}
                  className="h-10 px-3 rounded-[10px] bg-[#07130e] border border-[#1f332a] focus:border-[#34d399] focus:outline-none text-white"
                />
                <input
                  type="email"
                  required
                  placeholder="Email"
                  value={uEmail}
                  onChange={(e) => setUEmail(e.target.value)}
                  className="h-10 px-3 rounded-[10px] bg-[#07130e] border border-[#1f332a] focus:border-[#34d399] focus:outline-none text-white"
                />
                <input
                  type="text"
                  placeholder="NPM (opsional)"
                  value={uNpm}
                  onChange={(e) => setUNpm(e.target.value)}
                  className="h-10 px-3 rounded-[10px] bg-[#07130e] border border-[#1f332a] focus:border-[#34d399] focus:outline-none text-white"
                />
                <select
                  value={uRole}
                  onChange={(e) => setURole(e.target.value)}
                  aria-label="Pilih Role Akun"
                  className="h-10 px-3 rounded-[10px] bg-[#07130e] border border-[#1f332a] focus:border-[#34d399] focus:outline-none text-white"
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
                    className="w-full h-10 pl-3 pr-10 rounded-[10px] bg-[#07130e] border border-[#1f332a] focus:border-[#34d399] focus:outline-none text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowUPassword((p) => !p)}
                    aria-label={showUPassword ? "Sembunyikan password" : "Tampilkan password"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#98aea4] hover:text-white cursor-pointer"
                  >
                    {showUPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 rounded-[10px] bg-[#34d399] hover:bg-[#10b981] text-[#07130e] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Plus className="w-4 h-4" />
                  <span>{saving ? "Menyimpan..." : "Tambah Akun"}</span>
                </button>
              </div>

              {userMsg && (
                <p className={`text-xs font-semibold ${userMsg.type === "ok" ? "text-[#34d399]" : "text-[#fca5a5]"}`}>
                  {userMsg.text}
                </p>
              )}
            </form>

            {/* Filter & Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {["ALL", ...SSO_ROLES].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`px-3 py-1.5 rounded-[8px] text-[11px] font-bold border transition-colors cursor-pointer ${
                      roleFilter === r
                        ? "bg-[#34d399] text-[#07130e] border-[#34d399]"
                        : "bg-[#0b1b14] text-[#98aea4] border-[#1f332a] hover:border-[#4e7a66]"
                    }`}
                  >
                    {r === "ALL" ? "Semua" : r} ({roleCounts[r] ?? 0})
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <Search
                  aria-hidden="true"
                  className="w-4 h-4 text-[#7ea192] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="text"
                  placeholder="Cari nama, email, NPM..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full h-9 pl-9 pr-3 rounded-[10px] bg-[#0b1b14] border border-[#1f332a] focus:border-[#34d399] focus:outline-none text-xs text-white"
                />
              </div>
            </div>

            {/* User List */}
            <div className="rounded-[16px] bg-[#0b1b14] border border-[#1f332a] overflow-hidden">
              {!usersLoaded ? (
                <div className="p-8 text-center text-xs text-[#98aea4]">Memuat daftar akun...</div>
              ) : filteredUsers.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#98aea4]">
                  Tidak ada akun yang cocok dengan filter.
                </div>
              ) : (
                <div className="divide-y divide-[#1f332a] max-h-[520px] overflow-y-auto">
                  {filteredUsers.map((u) => (
                    <div
                      key={u.id}
                      className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-white truncate">
                          {u.name}
                          {u.id === user.id && (
                            <span className="ml-2 text-[10px] font-semibold text-[#34d399]">(Anda)</span>
                          )}
                        </div>
                        <div className="text-[#98aea4] truncate">
                          {u.email}
                          {u.npm ? ` · NPM ${u.npm}` : ""}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label={`Ubah role untuk ${u.name}`}
                          value={u.accountType}
                          disabled={u.id === user.id}
                          onChange={(e) => handleUpdateUserRole(u, e.target.value)}
                          className="h-8 px-2.5 rounded-[8px] bg-[#07130e] border border-[#2f5244] text-[11px] font-bold text-[#e8ecc4] focus:border-[#34d399] focus:outline-none disabled:opacity-50"
                        >
                          {SSO_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          disabled={u.id === user.id}
                          onClick={() => handleToggleUserActive(u)}
                          className={`h-8 px-3 rounded-[8px] text-[11px] font-bold border cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            u.isActive
                              ? "bg-[#152921] text-[#34d399] border-[#4e7a66]"
                              : "bg-[#1f1214] text-[#fca5a5] border-[#7f1d1d]"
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
      </main>

      {/* Change Password Modal */}
      {passwordModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
        >
          <div className="w-full max-w-md bg-[#0b1b14] border border-[#1f332a] rounded-[18px] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-white">Ganti Password Terpusat</h3>
              <button
                type="button"
                onClick={() => setPasswordModal(false)}
                aria-label="Tutup modal ganti password"
                className="p-1.5 text-[#98aea4] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="block text-xs text-[#98aea4] mb-1">Password Saat Ini</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full h-10 px-3 rounded-[10px] bg-[#07130e] border border-[#1f332a] focus:border-[#34d399] focus:outline-none text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#98aea4] mb-1">Password Baru (min. 6 karakter)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-10 px-3 rounded-[10px] bg-[#07130e] border border-[#1f332a] focus:border-[#34d399] focus:outline-none text-sm text-white"
                />
              </div>
              {pwdMsg && (
                <p
                  className={`text-xs font-semibold ${
                    pwdMsg.type === "ok" ? "text-[#34d399]" : "text-[#fca5a5]"
                  }`}
                >
                  {pwdMsg.text}
                </p>
              )}
              <button
                type="submit"
                disabled={saving}
                className="w-full h-10 rounded-[10px] bg-[#34d399] hover:bg-[#10b981] text-[#07130e] text-xs font-bold cursor-pointer disabled:opacity-60"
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
