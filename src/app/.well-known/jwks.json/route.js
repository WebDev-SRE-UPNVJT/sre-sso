import { NextResponse } from "next/server";
import { getRsaKeys } from "@/lib/ssoCrypto";

export const dynamic = "force-dynamic";

export async function GET() {
  const { publicJwk } = await getRsaKeys();
  return NextResponse.json(
    { keys: [publicJwk] },
    {
      headers: {
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    }
  );
}
