import { NextResponse } from "next/server";
import { z } from "zod";
import { DOCUMENT_TYPES } from "@/domain/types";
import { getAuth } from "@/server/auth/guard";
import { assertCsrf } from "@/server/auth/cookies";
import { DocumentError, uploadDocument } from "@/server/storage/service";

const ownerSchema = z.enum(["USER", "VEHICLE", "DEAL"]);
const typeSchema = z.enum(DOCUMENT_TYPES);
const retentionSchema = z.enum(["FICA", "KYC", "DEAL", "DISPUTE"]).optional();

export async function POST(request: Request) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "sign in first" }, { status: 401 });
  if (!assertCsrf(request)) {
    return NextResponse.json({ error: "security check failed · refresh + try again" }, { status: 403 });
  }

  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "expected form data" }, { status: 400 });

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "attach a file" }, { status: 400 });
  }

  const ownerType = ownerSchema.safeParse(form.get("ownerType"));
  const ownerId = z.string().min(1).max(100).safeParse(form.get("ownerId"));
  const type = typeSchema.safeParse(form.get("type"));
  const retentionClass = retentionSchema.safeParse(form.get("retentionClass") ?? undefined);

  if (!ownerType.success || !ownerId.success || !type.success) {
    return NextResponse.json({ error: "invalid document metadata" }, { status: 400 });
  }

  try {
    const result = await uploadDocument({
      actor: auth.user,
      ownerType: ownerType.data,
      ownerId: ownerId.data,
      type: type.data,
      filename: file.name,
      mimeType: file.type,
      bytes: Buffer.from(await file.arrayBuffer()),
      retentionClass: retentionClass.success ? retentionClass.data : undefined,
    });

    const { encryption: _encryption, ...safe } = result.record;
    return NextResponse.json(
      { ok: !result.rejected, rejected: result.rejected, document: safe },
      { status: result.rejected ? 422 : 201 },
    );
  } catch (error) {
    if (error instanceof DocumentError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("document upload failed", error);
    return NextResponse.json({ error: "upload didn't work" }, { status: 500 });
  }
}
