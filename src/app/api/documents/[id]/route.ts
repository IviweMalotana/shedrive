import { NextResponse } from "next/server";
import { getAuth } from "@/server/auth/guard";
import { assertCsrf } from "@/server/auth/cookies";
import { stepUpSatisfies } from "@/domain/auth";
import { DocumentError, deleteDocument } from "@/server/storage/service";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "sign in first" }, { status: 401 });
  if (!assertCsrf(request)) {
    return NextResponse.json({ error: "security check failed · refresh + try again" }, { status: 403 });
  }
  if (!stepUpSatisfies(auth.session, "ANY")) {
    return NextResponse.json(
      { code: "STEP_UP_REQUIRED", error: "confirm it's you before deleting a doc" },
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
    return NextResponse.json({ error: "delete didn't work" }, { status: 500 });
  }
}
