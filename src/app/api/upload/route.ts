import { context } from "@/lib/auth";
import { apiError, sameOrigin, rateLimit, HttpError } from "@/lib/security";
import { storeFile } from "@/lib/storage";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const ctx = await context();
    rateLimit(`upload:${ctx.user.id}`, 20);
    if (Number(request.headers.get("content-length")) > 11 * 1024 * 1024)
      throw new HttpError(413, "File too large");
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new HttpError(400, "Choose a file");
    return Response.json(await storeFile(file, ctx.household.id));
  } catch (e) {
    return apiError(e);
  }
}
