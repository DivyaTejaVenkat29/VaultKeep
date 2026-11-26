import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { uploads } from "@/db/schema";
import { context } from "@/lib/auth";
import { apiError, HttpError } from "@/lib/security";
import { readAsset } from "@/lib/storage";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const ctx = await context(),
      { id } = await params;
    const file = db
      .select()
      .from(uploads)
      .where(and(eq(uploads.id, id), eq(uploads.householdId, ctx.household.id)))
      .get();
    if (!file) throw new HttpError(404, "File not found");
    const { data } = await readAsset(`/api/files/${id}`);
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": file.mime,
        "Cache-Control": "private, no-store",
        "Content-Disposition": `inline; filename="${file.filename}"`,
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch (e) {
    return apiError(e);
  }
}
