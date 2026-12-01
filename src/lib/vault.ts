import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { appliances, coverages, serviceLogs, uploads } from "@/db/schema";
import { ApplianceInput } from "./validation";
import { coverageDates, canAddAppliance, coverageStatus } from "./warranty";
import { brandSupport } from "./brands";
import { HttpError } from "./security";
export function getAppliance(id: string, householdId: string) {
  const item = db
    .select()
    .from(appliances)
    .where(and(eq(appliances.id, id), eq(appliances.householdId, householdId)))
    .get();
  if (!item) throw new HttpError(404, "Appliance not found");
  return {
    ...item,
    coverages: db
      .select()
      .from(coverages)
      .where(eq(coverages.applianceId, id))
      .all()
      .map((c) => ({
        ...c,
        status:
          c.isEstimate || !item.purchaseDateVerified
            ? ("UNKNOWN" as const)
            : coverageStatus(c.startDate, c.endDate),
      })),
    services: db
      .select()
      .from(serviceLogs)
      .where(eq(serviceLogs.applianceId, id))
      .all()
      .sort((a, b) => b.serviceDate.localeCompare(a.serviceDate)),
  };
}
export function listAppliances(householdId: string) {
  return db
    .select({ id: appliances.id })
    .from(appliances)
    .where(eq(appliances.householdId, householdId))
    .all()
    .map((a) => getAppliance(a.id, householdId));
}
export function validateAssets(
  householdId: string,
  assets: (string | null | undefined)[],
) {
  const ids = assets
    .filter((a): a is string => !!a && a.startsWith("/api/files/"))
    .map((a) => a.split("/").pop()!);
  if (ids.length) {
    const owned = db
      .select()
      .from(uploads)
      .where(
        and(eq(uploads.householdId, householdId), inArray(uploads.id, ids)),
      )
      .all();
    if (ids.some((id) => !owned.some((f) => f.id === id)))
      throw new HttpError(403, "Attachment is not in this household");
  }
}
export function saveAppliance(
  data: ApplianceInput,
  ctx: { user: { id: string }; household: { id: string }; plan: string },
  id?: string,
  pending = false,
) {
  return db.transaction((tx) => {
    if (id) getAppliance(id, ctx.household.id);
    else if (
      !canAddAppliance(
        ctx.plan,
        tx
          .select()
          .from(appliances)
          .where(eq(appliances.householdId, ctx.household.id))
          .all().length,
      )
    )
      throw new HttpError(
        402,
        "Your free vault holds 12 appliances. Upgrade to Pro to add more.",
      );
    validateAssets(ctx.household.id, [
      data.invoiceImageUrl,
      data.serialStickerImageUrl,
      data.productImageUrl,
    ]);
    const { coverages: coverageData, ...fields } = data;
    const support = brandSupport(data.brand);
    const now = new Date().toISOString();
    const itemId = id || randomUUID();
    const values = {
      ...fields,
      brandSupportUrl: fields.brandSupportUrl || support?.url || "",
      brandSupportPhone: fields.brandSupportPhone || support?.phone || "",
      brandSupportEmail: fields.brandSupportEmail || support?.email || "",
      reviewStatus: pending
        ? ("PENDING_REVIEW" as const)
        : ("VERIFIED" as const),
      updatedAt: now,
    };
    if (id) {
      tx.update(appliances).set(values).where(eq(appliances.id, id)).run();
      tx.delete(coverages).where(eq(coverages.applianceId, id)).run();
    } else
      tx.insert(appliances)
        .values({
          ...values,
          id: itemId,
          householdId: ctx.household.id,
          createdById: ctx.user.id,
          createdAt: now,
        })
        .run();
    for (const c of coverageData) {
      const { startDate, endDate } = coverageDates(data.purchaseDate, c);
      tx.insert(coverages)
        .values({
          id: randomUUID(),
          applianceId: itemId,
          componentName: c.componentName,
          durationMonths: c.durationMonths,
          isEstimate: c.isEstimate,
          startBasis: c.startBasis,
          standardMonths: c.standardMonths,
          startDate,
          endDate,
          status:
            c.isEstimate || !data.purchaseDateVerified
              ? "UNKNOWN"
              : coverageStatus(startDate, endDate),
        })
        .run();
    }
    return itemId;
  });
}
export type Appliance = ReturnType<typeof getAppliance>;
