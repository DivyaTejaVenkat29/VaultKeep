import { beforeAll, describe, it, expect, vi } from "vitest";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { eq } from "drizzle-orm";
import { PDFDocument } from "pdf-lib";
import { db } from "../src/db";
import {
  users,
  households,
  members,
  notifications,
  appliances,
  coverages,
} from "../src/db/schema";
import { seed } from "../src/db/seed";
import {
  listAppliances,
  getAppliance,
  saveAppliance,
  validateAssets,
} from "../src/lib/vault";
import { applianceInput } from "../src/lib/validation";
import { addMonths } from "../src/lib/warranty";
import { collectReminders, notificationSupported } from "../src/lib/reminders";
import { claimPacket } from "../src/lib/pdf";
import { GET } from "../src/app/api/appliances/[id]/claim-packet/route";
const state = vi.hoisted(() => ({
  ctx: undefined as unknown,
  unauthorized: false,
}));
vi.mock("@/lib/auth", () => ({
  context: async () => {
    if (state.unauthorized) {
      const { HttpError } = await import("../src/lib/security");
      throw new HttpError(401, "Please sign in");
    }
    return state.ctx;
  },
}));
beforeAll(async () => {
  migrate(db, { migrationsFolder: "./drizzle" });
  await seed();
});
describe("Database, household boundaries and PDF endpoint", () => {
  it("seeds six complete records with layered coverage and logs", () => {
    const h = db.select().from(households).get()!;
    const items = listAppliances(h.id);
    expect(items).toHaveLength(6);
    expect(items.find((i) => i.brand === "Daikin")!.coverages).toHaveLength(3);
    expect(items.find((i) => i.brand === "Kent")!.services).toHaveLength(2);
  });
  it("does not allow cross-household reads or attachment references", () => {
    const item = db.select().from(appliances).get()!;
    expect(() => getAppliance(item.id, "unrelated-household")).toThrow(
      "Appliance not found",
    );
    expect(() =>
      validateAssets(item.householdId, [
        "/api/files/00000000-0000-0000-0000-000000000000",
      ]),
    ).toThrow("Attachment is not in this household");
  });
  it("creates idempotent warranty and service alerts", () => {
    expect(collectReminders()).toBeGreaterThanOrEqual(2);
    const count = db.select().from(notifications).all().length;
    expect(collectReminders()).toBe(0);
    expect(db.select().from(notifications).all()).toHaveLength(count);
    expect(
      db
        .select()
        .from(coverages)
        .all()
        .some((c) => c.alert30DaySent),
    ).toBe(true);
  });
  it("creates a multi-page PDF with embedded invoice and sticker pages", async () => {
    const h = db.select().from(households).get()!,
      item = listAppliances(h.id)[0];
    const bytes = await claimPacket(item);
    expect(Buffer.from(bytes).subarray(0, 5).toString()).toBe("%PDF-");
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBeGreaterThanOrEqual(3);
    expect(pdf.getTitle()).toContain(item.name);
  });
  it("enforces authentication and Pro entitlement at the PDF endpoint", async () => {
    const user = db.select().from(users).get()!,
      household = db.select().from(households).get()!,
      item = listAppliances(household.id)[0];
    const request = new Request(
        `http://localhost/api/appliances/${item.id}/claim-packet`,
      ),
      params = { params: Promise.resolve({ id: item.id }) };
    state.unauthorized = true;
    expect((await GET(request, params)).status).toBe(401);
    state.unauthorized = false;
    state.ctx = { user, household, plan: "FREE" };
    expect((await GET(request, params)).status).toBe(402);
    state.ctx = { user, household, plan: "PRO" };
    const result = await GET(request, params);
    expect(result.status).toBe(200);
    expect(result.headers.get("Content-Type")).toBe("application/pdf");
    expect(
      (await PDFDocument.load(await result.arrayBuffer())).getPageCount(),
    ).toBeGreaterThanOrEqual(3);
  });
  it("enforces the free appliance limit inside the database transaction", () => {
    db.insert(users)
      .values({
        id: "limit-user",
        name: "Limit",
        email: "limit@test.local",
        vaultToken: "limit-token",
        createdAt: new Date().toISOString(),
      })
      .run();
    db.insert(households)
      .values({
        id: "limit-house",
        name: "Limit",
        ownerId: "limit-user",
        inviteCode: "limit-code",
      })
      .run();
    db.insert(members)
      .values({
        id: "limit-member",
        userId: "limit-user",
        householdId: "limit-house",
        role: "OWNER",
        joinedAt: new Date().toISOString(),
      })
      .run();
    const data = applianceInput.parse({
      name: "Test appliance",
      brand: "LG",
      category: "OTHER",
      roomLocation: "Kitchen",
      purchaseDate: "2026-01-01",
      purchasePrice: 100,
      coverages: [{ componentName: "Unit", durationMonths: 12 }],
    });
    const ctx = {
      user: { id: "limit-user" },
      household: { id: "limit-house" },
      plan: "FREE",
    };
    for (let i = 0; i < 12; i++) saveAppliance(data, ctx);
    expect(() => saveAppliance(data, ctx)).toThrow("12 appliances");
    expect(
      db
        .select()
        .from(appliances)
        .where(eq(appliances.householdId, "limit-house"))
        .all(),
    ).toHaveLength(12);
    expect(() => saveAppliance(data, { ...ctx, plan: "PRO" })).not.toThrow();
  });
  it("withholds estimated coverage alerts and rechecks queued reminders after edits", () => {
    const household = db.select().from(households).get()!;
    const user = db
      .select()
      .from(users)
      .where(eq(users.id, household.ownerId))
      .get()!;
    const ctx = { user, household, plan: "PRO" };
    const data = applianceInput.parse({
      name: "Accuracy alert test",
      brand: "LG",
      category: "REFRIGERATOR",
      roomLocation: "Kitchen",
      purchaseDate: addMonths(new Date().toISOString().slice(0, 10), -12),
      purchaseDateVerified: true,
      purchasePrice: 26000,
      coverages: [
        { componentName: "Unit", durationMonths: 12, isEstimate: true },
      ],
    });
    const id = saveAppliance(data, ctx);
    collectReminders();
    expect(getAppliance(id, household.id).coverages[0].status).toBe("UNKNOWN");
    expect(
      db
        .select()
        .from(notifications)
        .where(eq(notifications.applianceId, id))
        .all(),
    ).toHaveLength(0);
    saveAppliance(
      {
        ...data,
        coverages: data.coverages.map((c) => ({ ...c, isEstimate: false })),
      },
      ctx,
      id,
    );
    collectReminders();
    const notice = db
      .select()
      .from(notifications)
      .where(eq(notifications.applianceId, id))
      .get()!;
    expect(notice).toBeDefined();
    expect(notificationSupported(notice, true)).toBe(true);
    saveAppliance(data, ctx, id);
    expect(notificationSupported(notice, true)).toBe(false);
  });
});
