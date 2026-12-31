"use client";

import React, { useState } from "react";
import {
  ExternalLink, KeyRound, LogOut, Plus, ShieldCheck, Trash2, X, Copy, Check, Layers, Users
} from "lucide-react";

export default function LauncherClient({ user, initialClients }) {
  const [clients, setClients] = useState(initialClients || []);
  const [passwordModal, setPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwdMsg, setPwdMsg] = useState(null);

  // Admin Client Manager state
  const [adminModal, setAdminModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newClientId, setNewClientId] = useState("");
  const [newLaunchUrl, setNewLaunchUrl] = useState("");
  const [newRedirectUri, setNewRedirectUri] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newAllowedTypes, setNewAllowedTypes] = useState("ALL");
  const [createdSecret, setCreatedSecret] = useState(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [adminError, setAdminError] = useState("");
  const [saving, setSaving] = useState(false);

  // Admin User Manager state
  const [usersModal, setUsersModal] = useState(false);
  const [ssoUsers, setSsoUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [uName, setUName] = useState("");
  const [uEmail, setUEmail] = useState("");
  const [uNpm, setUNpm] = useState("");
  const [uPassword, setUPassword] = useState("");
  const [uType, setUType] = useState("MEMBER");
  const [userMsg, setUserMsg] = useState(null);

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

  const handleCreateClient = async (e) => {
    e.preventDefault();
    setAdminError("");
    setCreatedSecret(null);
    setSaving(true);
    try {
      const allowedAccountTypes =
        newAllowedTypes === "STAFF_ADMIN" ? ["STAFF", "ADMIN"] : ["ALL"];
      const res = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          clientId: newClientId,
          launchUrl: newLaunchUrl,
          redirectUris: [newRedirectUri],
          description: newDescription,
          allowedAccountTypes,
        }),
      });
      const data = await res.json();
      if (res.ok && data.client) {
        setClients((prev) => [data.client, ...prev]);
        setCreatedSecret({ clientId: data.client.clientId, secret: data.clientSecret });
        setNewName("");
        setNewClientId("");
        setNewLaunchUrl("");
        setNewRedirectUri("");
        setNewDescription("");
      } else {
        setAdminError(data.error || "Gagal menambah aplikasi.");
      }
    } catch {
      setAdminError("Kesalahan koneksi.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClient = async (id) => {
    try {
      const res = await fetch(`/api/admin/clients?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setClients((prev) => prev.filter((c) => c.id !== id));
      }
    } catch {
      // ignore
    }
  };

  const handleOpenUsersModal = async () => {
    setUserMsg(null);
    setUsersModal(true);
    try {
      const res = await fetch("/api/admin/users");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setSsoUsers(data);
      }
    } catch {
      // ignore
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
          accountType: uType,
        }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setSsoUsers((prev) => [data.user, ...prev]);
        setUName("");
        setUEmail("");
        setUNpm("");
        setUPassword("");
        setUserMsg({ type: "ok", text: `Akun ${data.user.email} ditambahkan.` });
      } else {
        setUserMsg({ type: "err", text: data.error || "Gagal menambah akun." });
      }
    } catch {
      setUserMsg({ type: "err", text: "Kesalahan koneksi." });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleUserActive = async (targetUser) => {
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: targetUser.id, isActive: !targetUser.isActive }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setSsoUsers((prev) => prev.map((u) => (u.id === data.user.id ? data.user : u)));
      }
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.replace("/login");
  };

  return (
    <div className="min-h-screen bg-[#07130e] text-white flex flex-col">
      {/* Top Header */}
      <header className="border-b border-[#1f332a] bg-[#0b1b14]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-[8px] bg-[#e8ecc4] text-[#131f1c] text-xs font-black tracking-tight">
              SRE UPNVJT
            </span>
            <span className="text-xs font-bold text-[#34d399] uppercase tracking-wider hidden sm:inline">
              Account & App Launcher
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPwdMsg(null);
                setPasswordModal(true);
              }}
              className="h-9 px-3 rounded-[10px] border border-[#1f332a] bg-[#07130e] hover:border-[#4e7a66] text-xs font-semibold text-[#e8ecc4] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <KeyRound aria-hidden="true" className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ganti Password</span>
            </button>

            {user.isSuperAdmin && (
              <>
                <button
                  type="button"
                  onClick={handleOpenUsersModal}
                  className="h-9 px-3 rounded-[10px] border border-[#4e7a66] bg-[#152921] hover:bg-[#1a342a] text-xs font-bold text-[#e8ecc4] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Users aria-hidden="true" className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Kelola Akun</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreatedSecret(null);
                    setAdminError("");
                    setAdminModal(true);
                  }}
                  className="h-9 px-3 rounded-[10px] border border-[#4e7a66] bg-[#152921] hover:bg-[#1a342a] text-xs font-bold text-[#34d399] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Layers aria-hidden="true" className="w-3.5 h-3.5" />
                  <span>Kelola Aplikasi</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="h-9 px-3 rounded-[10px] border border-[#7f1d1d] bg-[#1f1214] hover:bg-[#2d181b] text-xs font-bold text-[#fca5a5] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut aria-hidden="true" className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        {/* Account Banner */}
        <section className="p-6 rounded-[18px] bg-[#0b1b14] border border-[#1f332a] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded-[5px] bg-[#152921] border border-[#4e7a66] text-[#34d399] text-[10px] font-bold uppercase tracking-wider">
                {user.accountType}
              </span>
              {user.npm && (
                <span className="text-xs font-mono text-[#98aea4]">NPM: {user.npm}</span>
              )}
            </div>
            <h1 className="text-2xl font-bold text-white">{user.name}</h1>
            <p className="text-xs text-[#98aea4]">{user.email}</p>
          </div>
          <div className="text-xs text-[#e8ecc4] bg-[#152921] border border-[#1f332a] px-4 py-3 rounded-[11px] flex items-center gap-2">
            <ShieldCheck aria-hidden="true" className="w-4 h-4 text-[#34d399] shrink-0" />
            <span>Sesi SSO Aktif. Pilih layanan di bawah untuk langsung masuk.</span>
          </div>
        </section>

        {/* Launcher Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Layanan & Aplikasi SRE</h2>
            <span className="text-xs text-[#98aea4]">{clients.length} layanan tersedia</span>
          </div>

          {clients.length === 0 ? (
            <div className="p-10 rounded-[18px] border border-[#1f332a] bg-[#0b1b14] text-center text-sm text-[#98aea4]">
              Belum ada aplikasi terdaftar yang aktif untuk akun Anda.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {clients.map((app) => (
                <a
                  key={app.id}
                  href={app.launchUrl}
                  className="group p-5 rounded-[14px] bg-[#0b1b14] border border-[#1f332a] hover:border-[#34d399] flex flex-col justify-between gap-4 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-bold text-white group-hover:text-[#34d399] transition-colors">
                        {app.name}
                      </span>
                      <ExternalLink aria-hidden="true" className="w-4 h-4 text-[#98aea4] group-hover:text-[#34d399] shrink-0" />
                    </div>
                    <p className="text-xs text-[#98aea4] leading-relaxed">
                      {app.description || "Masuk otomatis dengan akun terpusat SRE UPNVJT."}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#1f332a] flex items-center justify-between text-[11px] font-bold">
                    <span className="text-[#e8ecc4] font-mono">{app.clientId}</span>
                    <span className="text-[#34d399]">Buka Layanan</span>
                  </div>
                </a>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Change Password Modal */}
      {passwordModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-md bg-[#0b1b14] border border-[#1f332a] rounded-[18px] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Ganti Password Terpusat</h3>
              <button
                type="button"
                onClick={() => setPasswordModal(false)}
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
                  className="w-full h-10 px-3 rounded-[10px] bg-[#07130e] border border-[#1f332a] text-sm text-white"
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
                  className="w-full h-10 px-3 rounded-[10px] bg-[#07130e] border border-[#1f332a] text-sm text-white"
                />
              </div>
              {pwdMsg && (
                <p className={`text-xs font-semibold ${pwdMsg.type === "ok" ? "text-[#34d399]" : "text-[#fca5a5]"}`}>
                  {pwdMsg.text}
                </p>
              )}
              <button
                type="submit"
                disabled={saving}
                className="w-full h-10 rounded-[10px] bg-[#34d399] hover:bg-[#10b981] text-[#07130e] text-xs font-bold cursor-pointer"
              >
                {saving ? "Menyimpan..." : "Simpan Password Baru"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Admin Manage Clients Modal */}
      {adminModal && user.isSuperAdmin && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-2xl bg-[#0b1b14] border border-[#1f332a] rounded-[18px] p-6 space-y-5 max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Kelola Aplikasi Client SSO</h3>
              <button
                type="button"
                onClick={() => setAdminModal(false)}
                className="p-1.5 text-[#98aea4] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createdSecret && (
              <div className="p-4 rounded-[12px] bg-[#152921] border border-[#34d399] space-y-2 text-xs">
                <div className="font-bold text-[#34d399]">
                  Aplikasi dibuat! Simpan Client Secret ini sekarang (hanya muncul sekali):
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
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#34d399] text-[#07130e] font-bold cursor-pointer"
                >
                  {copiedSecret ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSecret ? "Tersalin" : "Salin Env"}</span>
                </button>
              </div>
            )}

            <form onSubmit={handleCreateClient} className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-[12px] bg-[#07130e] border border-[#1f332a]">
              <input
                type="text"
                required
                placeholder="Nama Aplikasi (mis. Web Event)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="h-10 px-3 rounded-[10px] bg-[#0b1b14] border border-[#1f332a] text-xs text-white"
              />
              <input
                type="text"
                required
                placeholder="Client ID (mis. sre-events)"
                value={newClientId}
                onChange={(e) => setNewClientId(e.target.value)}
                className="h-10 px-3 rounded-[10px] bg-[#0b1b14] border border-[#1f332a] text-xs font-mono text-white"
              />
              <input
                type="url"
                required
                placeholder="Launch URL (https://.../api/auth/signin/sre-sso)"
                value={newLaunchUrl}
                onChange={(e) => setNewLaunchUrl(e.target.value)}
                className="h-10 px-3 rounded-[10px] bg-[#0b1b14] border border-[#1f332a] text-xs text-white sm:col-span-2"
              />
              <input
                type="url"
                required
                placeholder="Redirect URI (https://.../api/auth/callback/sre-sso)"
                value={newRedirectUri}
                onChange={(e) => setNewRedirectUri(e.target.value)}
                className="h-10 px-3 rounded-[10px] bg-[#0b1b14] border border-[#1f332a] text-xs text-white sm:col-span-2"
              />
              <input
                type="text"
                placeholder="Deskripsi singkat"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                className="h-10 px-3 rounded-[10px] bg-[#0b1b14] border border-[#1f332a] text-xs text-white"
              />
              <select
                value={newAllowedTypes}
                onChange={(e) => setNewAllowedTypes(e.target.value)}
                className="h-10 px-3 rounded-[10px] bg-[#0b1b14] border border-[#1f332a] text-xs text-white"
              >
                <option value="ALL">Tampil untuk Semua (Member, Staff, Admin)</option>
                <option value="STAFF_ADMIN">Khusus Staff & Admin</option>
              </select>
              {adminError && <p className="text-xs text-[#fca5a5] sm:col-span-2">{adminError}</p>}
              <button
                type="submit"
                disabled={saving}
                className="sm:col-span-2 h-10 rounded-[10px] bg-[#34d399] hover:bg-[#10b981] text-[#07130e] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{saving ? "Menambahkan..." : "Tambah Aplikasi Client"}</span>
              </button>
            </form>

            <div className="space-y-2">
              {clients.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-[10px] bg-[#07130e] border border-[#1f332a] flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{c.name}</div>
                    <div className="font-mono text-[#98aea4] truncate">{c.clientId}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteClient(c.id)}
                    aria-label={`Hapus ${c.name}`}
                    className="p-2 rounded bg-[#1f1214] text-[#fca5a5] hover:bg-[#2d181b] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Admin Manage SSO Users Modal */}
      {usersModal && user.isSuperAdmin && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
          <div className="w-full max-w-2xl bg-[#0b1b14] border border-[#1f332a] rounded-[18px] p-6 space-y-5 max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Kelola Akun SSO ({ssoUsers.length})</h3>
              <button
                type="button"
                onClick={() => setUsersModal(false)}
                className="p-1.5 text-[#98aea4] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSsoUser} className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-[12px] bg-[#07130e] border border-[#1f332a]">
              <input
                type="text"
                required
                placeholder="Nama Lengkap"
                value={uName}
                onChange={(e) => setUName(e.target.value)}
                className="h-10 px-3 rounded-[10px] bg-[#0b1b14] border border-[#1f332a] text-xs text-white"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={uEmail}
                onChange={(e) => setUEmail(e.target.value)}
                className="h-10 px-3 rounded-[10px] bg-[#0b1b14] border border-[#1f332a] text-xs text-white"
              />
              <input
                type="text"
                placeholder="NPM (opsional)"
                value={uNpm}
                onChange={(e) => setUNpm(e.target.value)}
                className="h-10 px-3 rounded-[10px] bg-[#0b1b14] border border-[#1f332a] text-xs text-white"
              />
              <select
                value={uType}
                onChange={(e) => setUType(e.target.value)}
                className="h-10 px-3 rounded-[10px] bg-[#0b1b14] border border-[#1f332a] text-xs text-white"
              >
                <option value="MEMBER">MEMBER</option>
                <option value="STAFF">STAFF</option>
                <option value="ADMIN">ADMIN</option>
              </select>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Password (min. 6 karakter)"
                value={uPassword}
                onChange={(e) => setUPassword(e.target.value)}
                className="h-10 px-3 rounded-[10px] bg-[#0b1b14] border border-[#1f332a] text-xs text-white sm:col-span-2"
              />
              {userMsg && (
                <p className={`text-xs font-semibold sm:col-span-2 ${userMsg.type === "ok" ? "text-[#34d399]" : "text-[#fca5a5]"}`}>
                  {userMsg.text}
                </p>
              )}
              <button
                type="submit"
                disabled={saving}
                className="sm:col-span-2 h-10 rounded-[10px] bg-[#34d399] hover:bg-[#10b981] text-[#07130e] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{saving ? "Menyimpan..." : "Tambah Akun SSO"}</span>
              </button>
            </form>

            <input
              type="text"
              placeholder="Cari nama, email, atau NPM..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              className="w-full h-10 px-3 rounded-[10px] bg-[#07130e] border border-[#1f332a] text-xs text-white"
            />

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {ssoUsers
                .filter((u) => {
                  const q = userSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    (u.name || "").toLowerCase().includes(q) ||
                    (u.email || "").toLowerCase().includes(q) ||
                    (u.npm || "").toLowerCase().includes(q)
                  );
                })
                .map((u) => (
                  <div
                    key={u.id}
                    className="p-3 rounded-[10px] bg-[#07130e] border border-[#1f332a] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">
                        {u.name} <span className="text-[10px] font-mono text-[#34d399] ml-1">[{u.accountType}]</span>
                      </div>
                      <div className="text-[#98aea4] truncate">{u.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleUserActive(u)}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer shrink-0 ${
                        u.isActive
                          ? "bg-[#152921] text-[#34d399] border border-[#4e7a66]"
                          : "bg-[#1f1214] text-[#fca5a5] border border-[#7f1d1d]"
                      }`}
                    >
                      {u.isActive ? "Aktif" : "Nonaktif"}
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
