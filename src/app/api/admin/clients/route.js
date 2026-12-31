import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoClient, ssoUser } from "@/db/schema";
import {
  SSO_SESSION_COOKIE,
  generateRandomToken,
  sha256Hex,
  verifySsoSession,
} from "@/lib/ssoCrypto";

export const dynamic = "force-dynamic";

async function requireSuperAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SSO_SESSION_COOKIE)?.value;
  const session = await verifySsoSession(token);
  if (!session?.sub) return null;

  const user = await db.query.ssoUser.findFirst({
    where: eq(ssoUser.id, session.sub),
  });
  if (!user || !user.isActive || !user.isSuperAdmin) return null;
  return user;
}

export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const clients = await db.query.ssoClient.findMany({
    orderBy: [desc(ssoClient.createdAt)],
  });

  return NextResponse.json(
    clients.map((c) => ({
      id: c.id,
      clientId: c.clientId,
      name: c.name,
      description: c.description,
      launchUrl: c.launchUrl,
      redirectUris: c.redirectUris,
      allowedAccountTypes: c.allowedAccountTypes,
      showInLauncher: c.showInLauncher,
      isActive: c.isActive,
      createdAt: c.createdAt,
    }))
  );
}

export async function POST(req) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const clientId = String(body.clientId || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "-");
    const launchUrl = String(body.launchUrl || "").trim();
    const description = body.description ? String(body.description).trim() : null;
    const redirectUris = Array.isArray(body.redirectUris)
      ? body.redirectUris.map((u) => String(u).trim()).filter(Boolean)
      : [];
    const allowedAccountTypes = Array.isArray(body.allowedAccountTypes) && body.allowedAccountTypes.length > 0
      ? body.allowedAccountTypes
      : ["ALL"];
    const showInLauncher = body.showInLauncher !== undefined ? Boolean(body.showInLauncher) : true;

    if (!name || !clientId || !launchUrl || redirectUris.length === 0) {
      return NextResponse.json(
        { error: "Nama, Client ID, Launch URL, dan minimal 1 Redirect URI wajib diisi." },
        { status: 400 }
      );
    }

    const plainSecret = generateRandomToken(32);
    const clientSecretHash = sha256Hex(plainSecret);

    const [created] = await db
      .insert(ssoClient)
      .values({
        clientId,
        clientSecretHash,
        name,
        description,
        launchUrl,
        redirectUris,
        allowedAccountTypes,
        showInLauncher,
        isActive: true,
      })
      .returning();

    return NextResponse.json(
      {
        success: true,
        client: {
          id: created.id,
          clientId: created.clientId,
          name: created.name,
          description: created.description,
          launchUrl: created.launchUrl,
          redirectUris: created.redirectUris,
          allowedAccountTypes: created.allowedAccountTypes,
          showInLauncher: created.showInLauncher,
          isActive: created.isActive,
        },
        clientSecret: plainSecret, // Shown once to admin
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[admin/clients POST]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = parseInt(searchParams.get("id") || "", 10);
  if (isNaN(id)) {
    return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
  }

  await db.delete(ssoClient).where(eq(ssoClient.id, id));
  return NextResponse.json({ success: true });
}
