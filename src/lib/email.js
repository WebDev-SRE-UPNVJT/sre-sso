export async function sendEmail({ to, subject, html, text }) {
  // Primary: Resend REST API (no extra SDK required)
  if (process.env.RESEND_API_KEY) {
    const from =
      process.env.EMAIL_FROM_RESEND ||
      process.env.EMAIL_FROM ||
      "SRE UPN Veteran Jawa Timur <onboarding@resend.dev>";

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: Array.isArray(to) ? to : [to],
        subject,
        html,
        text,
      }),
    });

    if (res.ok) {
      return res.json();
    }

    const errText = await res.text().catch(() => "Unknown Resend error");
    console.warn("[sre-sso][email] Resend failed, checking SMTP fallback:", errText);
  }

  // Fallback: SMTP via nodemailer
  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    const nodemailer = (await import("nodemailer")).default;
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || "smtp.gmail.com",
      port: Number.parseInt(process.env.EMAIL_PORT || "587", 10),
      secure: process.env.EMAIL_SECURE === "true",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const from = process.env.EMAIL_FROM || `"SRE UPNVJT" <${process.env.EMAIL_USER}>`;
    return transporter.sendMail({
      from,
      to,
      subject,
      html,
      text,
    });
  }

  throw new Error("EMAIL_NOT_CONFIGURED");
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildOtpEmail({ name, otp, expiryMinutes = 10 }) {
  const safeName = escapeHtml(name || "Pengguna SRE");
  const safeOtp = escapeHtml(otp);

  const text = [
    `Halo ${name || "Pengguna SRE"},`,
    "",
    `Kode OTP untuk mengatur ulang kata sandi akun SRE UPNVJT SSO Anda adalah: ${otp}`,
    "",
    `Kode ini berlaku selama ${expiryMinutes} menit dan hanya dapat digunakan satu kali.`,
    "Jangan bagikan kode ini kepada siapa pun.",
    "",
    "Jika Anda tidak merasa meminta reset kata sandi, abaikan email ini.",
    "",
    "Salam,",
    "SRE UPN Veteran Jawa Timur",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kode OTP Reset Kata Sandi</title>
</head>
<body style="margin:0;padding:0;background-color:#f3f8f5;font-family:Inter,Arial,sans-serif;color:#082419;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background-color:#ffffff;border:1px solid #d3e0d8;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background-color:#06241a;padding:22px 28px;">
              <div style="font-size:16px;font-weight:800;letter-spacing:-0.01em;color:#ffffff;">SRE UPN Veteran Jawa Timur</div>
              <div style="font-size:11px;font-weight:600;letter-spacing:0.16em;text-transform:uppercase;color:#a7f3d0;margin-top:4px;">Single Sign-On</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#06241a;">Reset Kata Sandi</h1>
              <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#3f5a4f;">
                Halo <strong style="color:#06241a;">${safeName}</strong>, gunakan kode OTP 6 digit di bawah ini untuk memverifikasi permintaan reset kata sandi akun SSO Anda.
              </p>
              <div style="margin:20px 0;padding:18px;background-color:#f0fdf4;border:1px solid #a7f3d0;border-radius:12px;text-align:center;">
                <div style="font-size:32px;font-weight:800;letter-spacing:0.28em;color:#06241a;font-family:'Courier New',monospace;padding-left:0.28em;">
                  ${safeOtp}
                </div>
              </div>
              <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#3f5a4f;">
                Kode ini berlaku selama <strong>${expiryMinutes} menit</strong> dan hanya dapat digunakan satu kali. Demi keamanan, jangan bagikan kode ini kepada siapa pun.
              </p>
              <p style="margin:18px 0 0;padding-top:16px;border-top:1px solid #e6f0eb;font-size:12px;line-height:1.5;color:#5c7469;">
                Jika Anda tidak meminta reset kata sandi, Anda dapat mengabaikan email ini. Kata sandi akun Anda tidak akan berubah.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { html, text };
}
