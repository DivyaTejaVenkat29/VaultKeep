import { context } from "@/lib/auth";
import { apiError, HttpError, rateLimit } from "@/lib/security";
import { getAppliance } from "@/lib/vault";
import { claimPacket } from "@/lib/pdf";
export async function GET(
  _r: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const ctx = await context();
    if (ctx.plan !== "PRO")
      throw new HttpError(402, "Claim packets are included with Pro.");
    rateLimit(`pdf:${ctx.user.id}`, 10);
    const item = getAppliance((await params).id, ctx.household.id);
    return new Response(new Uint8Array(await claimPacket(item)), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="vaultkeep-${item.id}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    return apiError(e);
  }
}
