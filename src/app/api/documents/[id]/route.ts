import { NextResponse } from "next/server";
import { getAuth } from "@/server/auth/guard";
import { assertCsrf } from "@/server/auth/cookies";
import { isStepUp } from "@/server/auth/sessions";
import { DocumentError, deleteDocument } from "@/server/storage/service";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  if (!assertCsrf(request)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }
  if (!isStepUp(auth.session)) {
    return NextResponse.json(
      { code: "STEP_UP_REQUIRED", error: "Confirm your identity to delete a document" },
      { status: 403 },
    );
  }

  const { id } = await params;
  try {
    const record = await deleteDocument(id, auth.user);
    return NextResponse.json({ ok: true, deletedAt: record.deletedAt });
  } catch (error) {
    if (error instanceof DocumentError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
