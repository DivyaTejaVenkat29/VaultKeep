import { context } from "@/lib/auth";
import { apiError, sameOrigin } from "@/lib/security";
import { applianceInput } from "@/lib/validation";
import { saveAppliance, listAppliances } from "@/lib/vault";
export async function GET() {
  try {
    const ctx = await context();
    return Response.json(listAppliances(ctx.household.id));
  } catch (e) {
    return apiError(e);
  }
}
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const ctx = await context();
    const id = saveAppliance(applianceInput.parse(await request.json()), ctx);
    return Response.json({ id }, { status: 201 });
  } catch (e) {
    return apiError(e);
  }
}
