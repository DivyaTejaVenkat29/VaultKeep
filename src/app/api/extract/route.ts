import { z } from "zod";
import { context } from "@/lib/auth";
import { apiError, sameOrigin, rateLimit } from "@/lib/security";
import { validateAssets } from "@/lib/vault";
import { readAsset } from "@/lib/storage";
import { extract } from "@/lib/extraction";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const ctx = await context();
    rateLimit(`extract:${ctx.user.id}`, 10);
    const { urls, text } = z
      .object({
        urls: z.array(z.string().regex(/^\/api\/files\/[a-f0-9-]+$/)).max(2),
        text: z.string().max(20000).default(""),
      })
      .parse(await request.json());
    validateAssets(ctx.household.id, urls);
    return Response.json({
      ...(await extract(await Promise.all(urls.map(readAsset)), text)),
      sourceUrls: urls,
    });
  } catch (e) {
    return apiError(e);
  }
}
