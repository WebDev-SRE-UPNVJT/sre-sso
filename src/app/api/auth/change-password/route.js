import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoUser } from "@/db/schema";
import { SSO_SESSION_COOKIE, verifySsoSession } from "@/lib/ssoCrypto";
import { syncPortalPassword } from "@/lib/portalSync";

export const dynamic = "force-dynamic";

export async function POST(req) {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get(SSO_SESSION_COOKIE)?.value;
    const session = await verifySsoSession(sessionToken);

    if (!session?.sub) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");

    if (!currentPassword || newPassword.length < 6) {
      return NextResponse.json(
        { error: "Password lama wajib diisi dan password baru minimal 6 karakter." },
        { status: 400 }
      );
    }

    const user = await db.query.ssoUser.findFirst({
      where: eq(ssoUser.id, session.sub),
    });

    if (!user) {
      return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Password lama tidak sesuai." }, { status: 400 });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await db
      .update(ssoUser)
      .set({ passwordHash: newHash, updatedAt: new Date() })
      .where(eq(ssoUser.id, user.id));

    await syncPortalPassword({
      ssoUserId: user.id,
      email: user.email,
      passwordHash: newHash,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[change-password]", error);
    return NextResponse.json({ error: "Gagal memperbarui password." }, { status: 500 });
  }
}
