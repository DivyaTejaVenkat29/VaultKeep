import { beforeAll, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { users, households, notifications, appliances } from "../src/db/schema";
import { seed } from "../src/db/seed";
import { storeFile } from "../src/lib/storage";
import { collectReminders } from "../src/lib/reminders";
import { POST as ingest } from "../src/app/api/webhooks/ingest/route";
import { GET as getFile } from "../src/app/api/files/[id]/route";
import { POST as extractRoute } from "../src/app/api/extract/route";
const state = vi.hoisted(() => ({ ctx: undefined as unknown }));
vi.mock("@/lib/auth", () => ({ context: async () => state.ctx }));
beforeAll(async () => {
  migrate(db, { migrationsFolder: "./drizzle" });
  await seed();
  vi.stubEnv("OPENAI_API_KEY", "");
  vi.stubEnv("INGEST_SECRET", "pipeline-secret");
  vi.stubEnv("UPLOAD_DIR", `./data/test-uploads-${randomUUID()}`);
});
describe("Private documents and inbound review pipeline", () => {
  it("rejects invalid image and PDF bytes before storage", async () => {
    const h = db.select().from(households).get()!;
    await expect(
      storeFile(new File(["not-an-image"], "evil.png"), h.id),
    ).rejects.toThrow("valid JPEG");
    await expect(
      storeFile(new File(["%PDF-garbage"], "bad.pdf"), h.id),
    ).rejects.toThrow("valid PDF");
  });
  it("normalizes a real image and blocks another household from reading or extracting it", async () => {
    const user = db.select().from(users).get()!,
      household = db.select().from(households).get()!;
    const result = await storeFile(
      new File([readFileSync("public/icon-192.png")], "invoice.png", {
        type: "image/png",
      }),
      household.id,
    );
    state.ctx = { user, household, plan: "FREE" };
    const own = await getFile(new Request("http://localhost"), {
      params: Promise.resolve({ id: result.id }),
    });
    expect(own.status).toBe(200);
    expect(own.headers.get("Content-Type")).toBe("image/jpeg");
    expect(own.headers.get("Cache-Control")).toContain("no-store");
    state.ctx = { user, household: { id: "foreign" }, plan: "FREE" };
    expect(
      (
        await getFile(new Request("http://localhost"), {
          params: Promise.resolve({ id: result.id }),
        })
      ).status,
    ).toBe(404);
    const extract = await extractRoute(
      new Request("http://localhost/api/extract", {
        method: "POST",
        body: JSON.stringify({ urls: [result.url] }),
      }),
    );
    expect(extract.status).toBe(403);
  });
  it("requires a webhook secret and Pro, then deduplicates a pending review", async () => {
    const user = db.select().from(users).get()!;
    const payload = {
      MessageID: "test-forwarded-invoice-1",
      To: `vault+${user.vaultToken}@inbound.vaultkeep.app`,
      TextBody: "brand: LG\nserialNumber: TEST-9876",
    };
    const request = (secret = true) =>
      new Request("http://localhost/api/webhooks/ingest", {
        method: "POST",
        headers: secret
          ? {
              Authorization: "Bearer pipeline-secret",
              "Content-Type": "application/json",
            }
          : { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    expect((await ingest(request(false))).status).toBe(401);
    expect((await ingest(request())).status).toBe(402);
    db.update(users)
      .set({ planTier: "PRO" })
      .where(eq(users.id, user.id))
      .run();
    const result = await ingest(request());
    expect(result.status).toBe(201);
    const created = await result.json();
    expect(created.status).toBe("PENDING_REVIEW");
    const savedItem = db
      .select()
      .from(appliances)
      .where(eq(appliances.id, created.id))
      .get()!;
    expect(savedItem.purchaseDate).toBe("");
    expect(savedItem.purchaseDateVerified).toBe(false);
    const repeated = await ingest(request());
    expect(repeated.status).toBe(200);
    expect(await repeated.json()).toMatchObject({
      id: created.id,
      duplicate: true,
    });
    collectReminders();
    expect(
      db
        .select()
        .from(notifications)
        .where(eq(notifications.applianceId, created.id))
        .all(),
    ).toHaveLength(0);
  });
});
