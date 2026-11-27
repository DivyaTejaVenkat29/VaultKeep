import { describe, it, expect, vi } from "vitest";
import {
  fallbackExtract,
  extractionSchema,
  extract,
} from "../src/lib/extraction";
import { applianceInput, date } from "../src/lib/validation";
describe("Extraction review boundary", () => {
  it("does not invent data when no OCR service is configured", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    const result = await extract([]);
    expect(result.mode).toBe("offline");
    expect(result.serialNumber).toBe("");
    expect(result.purchaseDate).toBeNull();
    expect(result.confidence).toBe(0);
    expect(result.coverages).toEqual([]);
  });
  it("parses explicitly labeled inbound text deterministically", () => {
    const result = fallbackExtract(
      "brand: LG\ncategory: WASHING_MACHINE\nserialNumber: A01O0I\npurchaseDate: 2026-01-31\npurchasePrice: 34,999\ncurrency: INR",
    );
    expect(result.brand).toBe("LG");
    expect(result.serialNumber).toBe("A01O0I");
    expect(result.purchasePrice).toBe(34999);
    expect(result.confidence).toBe(0);
  });
  it("rejects invalid vision output and impossible dates", () => {
    expect(
      extractionSchema.safeParse({ ...fallbackExtract(), confidence: 1.2 })
        .success,
    ).toBe(false);
    expect(date.safeParse("2026-02-30").success).toBe(false);
    expect(date.safeParse("2026-02-28").success).toBe(true);
  });
  it("rejects unsafe attachment paths and support protocols", () => {
    const basic = {
      name: "Test appliance",
      brand: "LG",
      category: "OTHER",
      roomLocation: "Kitchen",
      purchaseDate: "2026-01-01",
      purchasePrice: 100,
      coverages: [{ componentName: "Unit", durationMonths: 12 }],
    };
    expect(
      applianceInput.safeParse({ ...basic, invoiceImageUrl: "../../.env" })
        .success,
    ).toBe(false);
    expect(
      applianceInput.safeParse({
        ...basic,
        brandSupportUrl: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });
});
