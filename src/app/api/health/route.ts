import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "shedrive",
    time: new Date().toISOString(),
    checks: {
      domain: "ok",
      adapters: "mock",
      escrow: "attorney_trust",
    },
  });
}
