import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users, households, ingestions } from "@/db/schema";
import { apiError, HttpError, requireSecret, rateLimit } from "@/lib/security";
import { storeFile, readAsset } from "@/lib/storage";
import { extract } from "@/lib/extraction";
import { saveAppliance } from "@/lib/vault";
import { applianceInput } from "@/lib/validation";
const attachment = z.object({
  Name: z.string().optional(),
  Content: z.string().max(14000000),
  ContentType: z.string(),
});
export async function POST(request: Request) {
  try {
    requireSecret(request, "INGEST_SECRET");
    if (Number(request.headers.get("content-length")) > 30 * 1024 * 1024)
      throw new HttpError(413, "Payload too large");
    let raw: Record<string, unknown>;
    const files: File[] = [];
    if (request.headers.get("content-type")?.includes("multipart/form-data")) {
      const form = await request.formData();
      raw = Object.fromEntries(
        [...form.entries()].filter(([, v]) => typeof v === "string"),
      );
      for (const [, value] of form.entries())
        if (value instanceof File) files.push(value);
    } else raw = await request.json();
    const recipient = String(
      raw.To || raw.to || raw.recipient || raw.alias || "",
    );
    const token = recipient.match(/vault\+([a-f0-9-]+)@/)?.[1];
    const user = token
      ? db.select().from(users).where(eq(users.vaultToken, token)).get()
      : undefined;
    if (!user) throw new HttpError(404, "Unknown vault alias");
    if (user.planTier !== "PRO")
      throw new HttpError(402, "Inbound forwarding requires Pro");
    rateLimit(`ingest:${user.id}`, 20);
    const household = db
      .select()
      .from(households)
      .where(eq(households.ownerId, user.id))
      .get()!;
    const externalId = String(
      raw.MessageID || raw["message-id"] || raw.id || "",
    );
    if (!externalId || externalId.length > 200)
      throw new HttpError(400, "A stable MessageID or id is required");
    const prior = db
      .select()
      .from(ingestions)
      .where(eq(ingestions.externalId, externalId))
      .get();
    if (prior) {
      if (prior.userId !== user.id)
        throw new HttpError(409, "Message identifier conflict");
      return Response.json({
        id: prior.applianceId,
        status: prior.status,
        duplicate: true,
      });
    }
    for (const a of z
      .array(attachment)
      .max(3)
      .parse(raw.Attachments || raw.attachments || []))
      files.push(
        new File([Buffer.from(a.Content, "base64")], a.Name || "attachment", {
          type: a.ContentType,
        }),
      );
    if (files.length > 3) throw new HttpError(400, "Maximum three attachments");
    const saved = [];
    for (const file of files) saved.push(await storeFile(file, household.id));
    const text = String(
      raw.TextBody || raw["body-plain"] || raw.text || "",
    ).slice(0, 20000);
    const extracted = await extract(
      await Promise.all(saved.slice(0, 2).map((f) => readAsset(f.url))),
      text,
    );
    const data = applianceInput.parse({
      name: `${extracted.brand || "Forwarded"} appliance - review required`,
      brand: extracted.brand || "Unverified",
      category: extracted.category,
      modelNumber: extracted.modelNumber,
      serialNumber: extracted.serialNumber,
      roomLocation: "Unassigned",
      purchaseDate:
        extracted.purchaseDate || new Date().toISOString().slice(0, 10),
      purchasePrice: extracted.purchasePrice || 0,
      currency: extracted.currency,
      retailerName: extracted.retailerName,
      invoiceImageUrl: saved[0]?.url,
      serialStickerImageUrl: saved[1]?.url,
      productImageUrl: saved[2]?.url,
      coverages: extracted.coverages.length
        ? extracted.coverages
        : [
            {
              componentName: "Unverified coverage - confirm terms",
              durationMonths: 12,
            },
          ],
      extractionConfidence: extracted.confidence,
      rawExtractedJson: extracted,
      notes:
        "Pending review. Any unknown purchase date defaults to ingestion date; unknown price defaults to zero. Verify all fields and coverage before relying on reminders.",
    });
    const id = db.transaction((tx) => {
      const id = saveAppliance(
        data,
        { user, household, plan: user.planTier },
        undefined,
        true,
      );
      tx.insert(ingestions)
        .values({
          id: randomUUID(),
          userId: user.id,
          provider: String(raw.provider || "email").slice(0, 30),
          externalId,
          payload: { text, attachmentCount: files.length },
          status: "PENDING_REVIEW",
          applianceId: id,
          createdAt: new Date().toISOString(),
        })
        .run();
      return id;
    });
    return Response.json({ id, status: "PENDING_REVIEW" }, { status: 201 });
  } catch (e) {
    return apiError(e);
  }
}
