import { describe, it, expect } from "vitest";
import { applianceInput } from "../src/lib/validation";
import {
  coverageDates,
  coverageStatus,
  warrantyStatus,
  dateLabel,
} from "../src/lib/warranty";
import { claimReadiness } from "../src/lib/readiness";
import { parseBillText } from "../src/lib/bill-parser";
import { extractionFormDetails } from "../src/lib/extraction-form";
import { extractionEvidence } from "../src/lib/evidence";
const base = {
  name: "Test fridge",
  brand: "LG",
  category: "REFRIGERATOR",
  roomLocation: "Kitchen",
  purchaseDate: "",
  purchasePrice: 26000,
  coverages: [{ componentName: "Unit", durationMonths: 12 }],
};
describe("Accuracy and claim preparation", () => {
  it("keeps unknown dates empty and defaults warranties to estimates", () => {
    const data = applianceInput.parse(base);
    expect(data.purchaseDate).toBe("");
    expect(data.purchaseDateVerified).toBe(false);
    expect(data.coverages[0].isEstimate).toBe(true);
    expect(coverageDates("", data.coverages[0])).toEqual({
      startDate: "",
      endDate: "",
    });
    expect(warrantyStatus("")).toBe("UNKNOWN");
    expect(dateLabel("")).toBe("Not recorded");
    expect(
      applianceInput.safeParse({ ...base, purchaseDateVerified: true }).success,
    ).toBe(false);
  });
  it("distinguishes concurrent, sequential, custom and unstated start rules", () => {
    expect(
      coverageDates("2024-02-29", {
        durationMonths: 12,
        startBasis: "PURCHASE",
      }).endDate,
    ).toBe("2025-02-28");
    expect(
      coverageDates("2024-02-29", {
        durationMonths: 12,
        startBasis: "AFTER_STANDARD",
        standardMonths: 24,
      }),
    ).toEqual({ startDate: "2026-02-28", endDate: "2027-02-28" });
    expect(
      coverageDates("2024-02-29", {
        durationMonths: 12,
        startBasis: "CUSTOM",
        startDate: "2025-05-01",
      }).endDate,
    ).toBe("2026-05-01");
    expect(
      coverageDates("2024-02-29", { durationMonths: 12, startBasis: "UNKNOWN" })
        .endDate,
    ).toBe("");
    expect(
      applianceInput.safeParse({
        ...base,
        purchaseDate: "2024-02-29",
        purchaseDateVerified: true,
        coverages: [
          {
            componentName: "Extended",
            durationMonths: 12,
            startBasis: "AFTER_STANDARD",
            standardMonths: 0,
            isEstimate: false,
          },
        ],
      }).success,
    ).toBe(false);
  });
  it("keeps future extended coverage out of active warranties", () => {
    expect(
      coverageStatus(
        "2027-11-04",
        "2028-11-04",
        new Date("2026-11-28T00:00:00Z"),
      ),
    ).toBe("UPCOMING");
  });
  it("does not declare an incomplete or estimated claim ready", () => {
    const checks = claimReadiness({
      ...base,
      modelNumber: "",
      serialNumber: "",
      coverages: [{ isEstimate: true, startDate: "", endDate: "" }],
    });
    expect(checks.every((c) => !c.ready)).toBe(true);
    const ready = claimReadiness({
      ...base,
      purchaseDate: "2024-02-29",
      purchaseDateVerified: true,
      modelNumber: "GL-S292SPZY",
      serialNumber: "SN123",
      invoiceImageUrl: "/api/files/abc",
      serialStickerImageUrl: "/api/files/def",
      coverages: [
        { isEstimate: false, startDate: "2024-02-29", endDate: "2025-02-28" },
      ],
    });
    expect(ready.every((c) => c.ready)).toBe(true);
  });
  it("classifies a fan and an AC stabilizer as their actual product types", () => {
    expect(parseBillText("Orient ceiling fan").category).toBe("FAN");
    expect(
      parseBillText("V-GUARD voltage stabilizer for inverter AC").category,
    ).toBe("STABILIZER");
    expect(parseBillText("LG refrigerator").category).toBe("REFRIGERATOR");
    const previous = {
      name: "V-GUARD Air Conditioner - VWR 400",
      brand: "V-GUARD",
      category: "AC",
      modelNumber: "VWR 400",
      brandSupportPhone: "",
      brandSupportEmail: "",
      brandSupportUrl: "",
    };
    expect(
      extractionFormDetails(previous, { ...previous, category: "STABILIZER" })
        .name,
    ).toBe("V-GUARD Voltage Stabilizer - VWR 400");
  });
  it("only accepts structured evidence with a valid document reference", () => {
    expect(
      extractionEvidence({
        evidence: [
          {
            field: "purchaseDate",
            quote: "Invoice Date: 04-11-2024",
            documentIndex: 1,
            page: 1,
          },
        ],
      }),
    ).toHaveLength(1);
    expect(
      extractionEvidence({
        evidence: [
          {
            field: "purchaseDate",
            quote: "invented",
            documentIndex: 9,
            page: 1,
          },
        ],
      }),
    ).toEqual([]);
  });
});
