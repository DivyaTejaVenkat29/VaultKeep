import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { serviceLogs } from "@/db/schema";
import { context } from "@/lib/auth";
import { apiError, sameOrigin } from "@/lib/security";
import { serviceInput } from "@/lib/validation";
import { getAppliance, validateAssets } from "@/lib/vault";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    sameOrigin(request);
    const ctx = await context(),
      { id } = await params;
    getAppliance(id, ctx.household.id);
    const data = serviceInput.parse(await request.json());
    validateAssets(ctx.household.id, [data.receiptImageUrl]);
    db.insert(serviceLogs)
      .values({ ...data, id: randomUUID(), applianceId: id })
      .run();
    return Response.json({ ok: true }, { status: 201 });
  } catch (e) {
    return apiError(e);
  }
}
