# SRE UPNVJT Account & Single Sign-On (`sre-sso`)

Server identitas terpusat (OAuth 2.0 / OpenID Connect) untuk seluruh ekosistem layanan digital **Society of Renewable Energy (SRE) UPN Veteran Jawa Timur**.

- **Production URL**: `https://sso.sreupnjatim.com`
- **Role SSO**: `ADMIN`, `OFFICER`, `MENTOR`, `MEMBER`
- **Fitur Utama**:
  - Login terpusat (`/login`) & proteksi redirect otomatis jika sudah login.
  - Reset kata sandi mandiri menggunakan OTP 6 digit via email (`/forgot-password`).
  - Dashboard peluncur layanan berbasis role (`/`), riwayat *Terakhir Dibuka* (`localStorage`), serta tema Terang & Gelap.
  - Panel Admin (`ADMIN`) untuk mengelola layanan client (visibilitas per role) dan manajemen akun + sinkronisasi ke tabel `public."user"` Portal Utama.

---

## Setup Lokal

1. Salin `.env.example` menjadi `.env` (atau `.env.local`) dan lengkapi nilainya:
   ```env
   DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-ap-northeast-2.pooler.supabase.com:6543/postgres"
   SSO_ISSUER_URL="http://localhost:3001"
   SSO_SESSION_SECRET="<64-char-random-hex>"
   SSO_RSA_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"
   SSO_RSA_KEY_ID="sre-sso-key-1"
   ```
   Untuk mengirim OTP reset kata sandi, isi salah satu konfigurasi email (`RESEND_API_KEY` atau SMTP `EMAIL_HOST`/`EMAIL_USER`/`EMAIL_PASS`). Saat development tanpa konfigurasi email, OTP dicetak di terminal server (`[sre-sso][DEV OTP]`).
2. Install dependensi & jalankan migrasi skema `sso`:
   ```bash
   npm install
   npm run db:migrate
   npm run dev
   ```
   Server berjalan di `http://localhost:3001`.

---

## Panduan Menyambungkan Web Layanan Baru ke SRE SSO

Misalkan Anda membuat web layanan baru seperti **Shortlink SRE** (`https://link.sreupnjatim.com`) atau **Web Event**. Ikuti 4 langkah berikut:

### Langkah 1 — Daftarkan Aplikasi di Panel Admin SSO

1. Login sebagai `ADMIN` di `https://sso.sreupnjatim.com`.
2. Buka menu **Kelola Aplikasi**.
3. Isi formulir **Tambah Layanan Baru**:
   - **Nama Layanan**: mis. `Shortlink SRE`
   - **Client ID**: mis. `sre-shortlink`
   - **Launch URL**: URL yang langsung memicu login SSO, misal:
     `https://link.sreupnjatim.com/api/auth/signin/sre-sso`
   - **Redirect URI**: callback OAuth di web baru Anda, misal:
     ```text
     https://link.sreupnjatim.com/api/auth/callback/sre-sso
     http://localhost:3002/api/auth/callback/sre-sso
     ```
   - **Role yang Diizinkan**: centang role yang boleh melihat dan mengakses layanan ini (contoh untuk Shortlink internal: centang `ADMIN` dan `OFFICER`, matikan `MEMBER`).
4. Klik **Tambah Layanan**, lalu **salin `SSO_CLIENT_ID` dan `SSO_CLIENT_SECRET`** yang muncul (secret hanya ditampilkan satu kali).

> **Catatan Keamanan**: Pembatasan role diberlakukan di dashboard **dan** di endpoint `/oauth/authorize` (akan mengembalikan `403 access_denied` jika role user tidak diizinkan).

---

### Langkah 2 — Tambahkan Environment Variables di Web Baru

Tambahkan variabel berikut ke `.env` / environment Vercel web layanan baru:

```env
SSO_ISSUER_URL="https://sso.sreupnjatim.com"
SSO_CLIENT_ID="sre-shortlink"
SSO_CLIENT_SECRET="<secret-dari-panel-admin-sso>"

# Jika memakai NextAuth
NEXTAUTH_URL="https://link.sreupnjatim.com"
NEXTAUTH_SECRET="<random-secret-berbeda-untuk-web-ini>"
```

---

### Langkah 3 — Tambahkan Kode Integrasi SSO di Web Baru

#### Opsi A: Next.js + NextAuth v4 (`next-auth`) — Direkomendasikan

1. Daftarkan provider `sre-sso` di konfigurasi NextAuth (mis. `src/lib/authOptions.js`):

```javascript
import NextAuth from "next-auth";

export const authOptions = {
  providers: [
    {
      id: "sre-sso",
      name: "SRE UPNVJT SSO",
      type: "oauth",
      wellKnown: `${process.env.SSO_ISSUER_URL.replace(/\/$/, "")}/.well-known/openid-configuration`,
      authorization: { params: { scope: "openid email profile" } },
      idToken: true,
      checks: ["pkce", "state"],
      clientId: process.env.SSO_CLIENT_ID,
      clientSecret: process.env.SSO_CLIENT_SECRET,
      profile(profile) {
        return {
          id: String(profile.sub),
          name: profile.name || profile.email,
          email: profile.email,
          npm: profile.npm || null,
          accountType: profile.accountType || "MEMBER",
        };
      },
    },
  ],
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, user, profile }) {
      if (user) {
        token.id = user.id;
        token.npm = user.npm ?? profile?.npm ?? null;
        token.accountType = user.accountType ?? profile?.accountType ?? "MEMBER";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.npm = token.npm;
        session.user.accountType = token.accountType;
      }
      return session;
    },
  },
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
```

2. Buat route NextAuth di `src/app/api/auth/[...nextauth]/route.js` (App Router) atau `pages/api/auth/[...nextauth].js` (Pages Router).
3. Di halaman login web baru, pasang tombol masuk:

```jsx
"use client";
import { signIn } from "next-auth/react";

export function LoginWithSsoButton() {
  return (
    <button onClick={() => signIn("sre-sso", { callbackUrl: "/dashboard" })}>
      Masuk dengan SRE SSO
    </button>
  );
}
```

> **Tip Auto-Login dari Launcher**: Karena `Launch URL` mengarah ke `/api/auth/signin/sre-sso`, saat user mengklik kartu di dashboard `sso.sreupnjatim.com`, web baru sebaiknya memiliki middleware/redirect atau halaman `/api/auth/signin/sre-sso` (NextAuth v4 bawaan menyediakan halaman konfirmasi POST, atau buat route GET redirect ke `signIn("sre-sso")` bila ingin langsung 1-klik).

---

#### Opsi B: Custom Backend / Tanpa NextAuth (Express, Fastify, Hono, dll.)

Alur standar **OAuth 2.0 Authorization Code + PKCE (`S256`)**:

1. **Mulai Login**: buat `state` acak + `code_verifier` (random string) lalu hitung `code_challenge = base64url(sha256(code_verifier))`. Simpan `state` dan `code_verifier` di cookie HTTP-only sementara, lalu redirect browser ke:
   ```text
   https://sso.sreupnjatim.com/oauth/authorize
     ?client_id=sre-shortlink
     &redirect_uri=https%3A%2F%2Flink.sreupnjatim.com%2Fapi%2Fauth%2Fcallback
     &response_type=code
     &scope=openid%20email%20profile
     &state=<STATE>
     &code_challenge=<CODE_CHALLENGE>
     &code_challenge_method=S256
   ```
2. **Callback**: terima `?code=...&state=...`, cocokkan `state` dengan cookie, lalu tukar `code` di server dengan `POST`:
   ```javascript
   const tokenRes = await fetch(`${process.env.SSO_ISSUER_URL}/api/oauth/token`, {
     method: "POST",
     headers: { "Content-Type": "application/x-www-form-urlencoded" },
     body: new URLSearchParams({
       grant_type: "authorization_code",
       code,
       redirect_uri: "https://link.sreupnjatim.com/api/auth/callback",
       client_id: process.env.SSO_CLIENT_ID,
       client_secret: process.env.SSO_CLIENT_SECRET,
       code_verifier: savedCodeVerifier,
     }),
   });
   const { access_token, id_token } = await tokenRes.json();
   ```
3. **Ambil Data User**:
   - Bisa langsung verifikasi `id_token` (algoritma `RS256`) memakai `https://sso.sreupnjatim.com/.well-known/jwks.json`, **atau**
   - Panggil endpoint UserInfo:
     ```javascript
     const userRes = await fetch(`${process.env.SSO_ISSUER_URL}/api/oauth/userinfo`, {
       headers: { Authorization: `Bearer ${access_token}` },
     });
     const ssoUser = await userRes.json();
     ```

---

### Langkah 4 — Gunakan Klaim & Role di Web Baru

Payload yang dikirim `sre-sso` pada `id_token` dan `/api/oauth/userinfo`:

```json
{
  "sub": "uuid-user-sso",
  "email": "nama@student.upnjatim.ac.id",
  "email_verified": true,
  "name": "Nama Lengkap",
  "npm": "23081010001",
  "accountType": "OFFICER"
}
```

Contoh proteksi tambahan di halaman/API web baru berdasarkan `accountType`:

```javascript
const ALLOWED_ROLES = ["ADMIN", "OFFICER"];
if (!ALLOWED_ROLES.includes(session?.user?.accountType)) {
  return new Response("Forbidden", { status: 403 });
}
```

---

## Ringkasan Endpoint OIDC & Auth

| Endpoint | Method | Fungsi |
|---|---|---|
| `/.well-known/openid-configuration` | `GET` | OIDC Discovery document |
| `/.well-known/jwks.json` | `GET` | Public key RSA (`RS256`) untuk verifikasi JWT |
| `/oauth/authorize` | `GET` | Halaman otorisasi + cek akses role client |
| `/api/oauth/token` | `POST` | Tukar authorization code (+ PKCE) menjadi `id_token` & `access_token` |
| `/api/oauth/userinfo` | `GET` | Ambil profil & `accountType` user dari `Bearer access_token` |
| `/api/auth/login` | `POST` | Login akun terpusat |
| `/api/auth/logout` | `POST` | Hapus cookie sesi SSO (`sre_sso_session`) |
| `/api/auth/forgot-password` | `POST` | Kirim OTP 6 digit ke email |
| `/api/auth/verify-otp` | `POST` | Verifikasi OTP 6 digit & terbitkan `resetToken` |
| `/api/auth/reset-password` | `POST` | Simpan kata sandi baru (sinkron ke Portal Utama) |
