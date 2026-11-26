import { eq } from "drizzle-orm";
import { db } from "@/db";
import { appliances } from "@/db/schema";
import { context } from "@/lib/auth";
import { apiError, sameOrigin } from "@/lib/security";
import { applianceInput } from "@/lib/validation";
import { getAppliance, saveAppliance } from "@/lib/vault";
type Params = { params: Promise<{ id: string }> };
export async function GET(_r: Request, { params }: Params) {
  try {
    const ctx = await context();
    return Response.json(getAppliance((await params).id, ctx.household.id));
  } catch (e) {
    return apiError(e);
  }
}
export async function PUT(request: Request, { params }: Params) {
  try {
    sameOrigin(request);
    const ctx = await context();
    return Response.json({
      id: saveAppliance(
        applianceInput.parse(await request.json()),
        ctx,
        (await params).id,
      ),
    });
  } catch (e) {
    return apiError(e);
  }
}
export async function DELETE(request: Request, { params }: Params) {
  try {
    sameOrigin(request);
    const ctx = await context();
    const item = getAppliance((await params).id, ctx.household.id);
    db.delete(appliances).where(eq(appliances.id, item.id)).run();
    return Response.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}
