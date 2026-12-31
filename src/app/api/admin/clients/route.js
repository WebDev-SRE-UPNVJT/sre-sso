import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ssoClient } from "@/db/schema";
import { recordAdminAudit, requireActiveAdmin } from "@/lib/session";
import { generateRandomToken, sha256Hex } from "@/lib/ssoCrypto";
import { normalizeAllowedRoles, parseJsonArray } from "@/lib/roles";

export const dynamic = "force-dynamic";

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
  const admin = await requireActiveAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const clients = await db.query.ssoClient.findMany({
    orderBy: [desc(ssoClient.createdAt)],
  });

  return NextResponse.json(clients.map(serializeClient));
}

export async function POST(req) {
  const admin = await requireActiveAdmin();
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

    await recordAdminAudit({
      actor: admin,
      action: "CREATE_CLIENT",
      targetType: "sso_client",
      targetId: created.clientId,
      details: { name: created.name, allowedAccountTypes },
      req,
    });

    return NextResponse.json(
      {
        success: true,
        client: serializeClient(created),
        clientSecret: plainSecret,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[admin/clients POST]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  const admin = await requireActiveAdmin();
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
    let rotatedPlainSecret = null;

    if (body.rotateSecret) {
      rotatedPlainSecret = generateRandomToken(32);
      updates.clientSecretHash = sha256Hex(rotatedPlainSecret);
    }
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

    await recordAdminAudit({
      actor: admin,
      action: rotatedPlainSecret ? "ROTATE_CLIENT_SECRET" : "UPDATE_CLIENT",
      targetType: "sso_client",
      targetId: updated.clientId,
      details: {
        name: updated.name,
        allowedAccountTypes: updated.allowedAccountTypes,
        isActive: updated.isActive,
        ...(rotatedPlainSecret ? { secretRotated: true } : {}),
      },
      req,
    });

    return NextResponse.json({
      success: true,
      client: serializeClient(updated),
      ...(rotatedPlainSecret ? { clientSecret: rotatedPlainSecret } : {}),
    });
  } catch (error) {
    console.error("[admin/clients PATCH]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req) {
  const admin = await requireActiveAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = parseInt(searchParams.get("id") || "", 10);
  if (isNaN(id)) {
    return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
  }

  const [deleted] = await db
    .delete(ssoClient)
    .where(eq(ssoClient.id, id))
    .returning({ clientId: ssoClient.clientId, name: ssoClient.name });

  if (deleted) {
    await recordAdminAudit({
      actor: admin,
      action: "DELETE_CLIENT",
      targetType: "sso_client",
      targetId: deleted.clientId,
      details: { name: deleted.name },
      req,
    });
  }

  return NextResponse.json({ success: true });
}
