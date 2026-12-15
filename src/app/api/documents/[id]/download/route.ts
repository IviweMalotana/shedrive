import { NextResponse } from "next/server";
import { getAuth } from "@/server/auth/guard";
import { DocumentError, readDocument } from "@/server/storage/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "sign in first" }, { status: 401 });

  const { id } = await params;
  try {
    const { record, bytes } = await readDocument(id, auth.user);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "content-type": record.mimeType ?? "application/octet-stream",
        "content-disposition": `attachment; filename="${record.type.toLowerCase()}"`,
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof DocumentError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "download didn't work" }, { status: 500 });
  }
}
