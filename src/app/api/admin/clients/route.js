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
import {
  isAdminUser,
  normalizeAllowedRoles,
  parseJsonArray,
} from "@/lib/roles";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SSO_SESSION_COOKIE)?.value;
  const session = await verifySsoSession(token);
  if (!session?.sub) return null;

  const user = await db.query.ssoUser.findFirst({
    where: eq(ssoUser.id, session.sub),
  });
  if (!user || !user.isActive || !isAdminUser(user)) return null;
  return user;
}

function serializeClient(c) {
  return {
    id: c.id,
    clientId: c.clientId,
    name: c.name,
    description: c.description,
    launchUrl: c.launchUrl,
    redirectUris: parseJsonArray(c.redirectUris, []),
    allowedAccountTypes: normalizeAllowedRoles(c.allowedAccountTypes),
    showInLauncher: Boolean(c.showInLauncher),
    isActive: Boolean(c.isActive),
    createdAt: c.createdAt,
  };
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const clients = await db.query.ssoClient.findMany({
    orderBy: [desc(ssoClient.createdAt)],
  });

  return NextResponse.json(clients.map(serializeClient));
}

export async function POST(req) {
  const admin = await requireAdmin();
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
    const redirectUris = parseJsonArray(body.redirectUris, [])
      .map((u) => String(u).trim())
      .filter(Boolean);
    const allowedAccountTypes = normalizeAllowedRoles(body.allowedAccountTypes);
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
        client: serializeClient(created),
        clientSecret: plainSecret, // Shown once to admin
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[admin/clients POST]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = parseInt(body.id, 10);
    if (isNaN(id)) {
      return NextResponse.json({ error: "ID aplikasi tidak valid." }, { status: 400 });
    }

    const updates = { updatedAt: new Date() };
    if (body.name !== undefined) {
      const name = String(body.name || "").trim();
      if (!name) return NextResponse.json({ error: "Nama aplikasi wajib diisi." }, { status: 400 });
      updates.name = name;
    }
    if (body.description !== undefined) {
      updates.description = body.description ? String(body.description).trim() : null;
    }
    if (body.launchUrl !== undefined) {
      const launchUrl = String(body.launchUrl || "").trim();
      if (!launchUrl) return NextResponse.json({ error: "Launch URL wajib diisi." }, { status: 400 });
      updates.launchUrl = launchUrl;
    }
    if (body.redirectUris !== undefined) {
      const redirectUris = parseJsonArray(body.redirectUris, [])
        .map((u) => String(u).trim())
        .filter(Boolean);
      if (redirectUris.length === 0) {
        return NextResponse.json({ error: "Minimal 1 Redirect URI wajib diisi." }, { status: 400 });
      }
      updates.redirectUris = redirectUris;
    }
    if (body.allowedAccountTypes !== undefined) {
      updates.allowedAccountTypes = normalizeAllowedRoles(body.allowedAccountTypes);
    }
    if (body.showInLauncher !== undefined) {
      updates.showInLauncher = Boolean(body.showInLauncher);
    }
    if (body.isActive !== undefined) {
      updates.isActive = Boolean(body.isActive);
    }

    const [updated] = await db
      .update(ssoClient)
      .set(updates)
      .where(eq(ssoClient.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Aplikasi tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      client: serializeClient(updated),
    });
  } catch (error) {
    console.error("[admin/clients PATCH]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req) {
  const admin = await requireAdmin();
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
