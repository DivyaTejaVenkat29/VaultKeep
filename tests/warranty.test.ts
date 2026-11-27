import { describe, it, expect } from "vitest";
import {
  addMonths,
  daysRemaining,
  warrantyStatus,
  canAddAppliance,
} from "../src/lib/warranty";
describe("Calendar warranty arithmetic", () => {
  it("clamps the day when a month has fewer days", () => {
    expect(addMonths("2024-01-31", 1)).toBe("2024-02-29");
    expect(addMonths("2023-01-31", 1)).toBe("2023-02-28");
    expect(addMonths("2024-02-29", 12)).toBe("2025-02-28");
  });
  it("preserves long component coverage across years", () =>
    expect(addMonths("2025-11-26", 120)).toBe("2035-11-26"));
  it("alerts in the final 30 calendar days and remains active through expiry day", () => {
    const now = new Date("2026-11-26T00:00:00Z");
    expect(daysRemaining("2026-12-14", now)).toBe(18);
    expect(warrantyStatus("2026-12-25", now)).toBe("EXPIRING_SOON");
    expect(warrantyStatus("2026-12-26", now)).toBe("EXPIRING_SOON");
    expect(warrantyStatus("2026-12-27", now)).toBe("ACTIVE");
    expect(warrantyStatus("2026-11-26", now)).toBe("EXPIRING_SOON");
    expect(warrantyStatus("2026-11-25", now)).toBe("EXPIRED");
  });
});
describe("Free and Pro entitlements", () => {
  it("allows twelve appliances but rejects the thirteenth", () => {
    expect(canAddAppliance("FREE", 11)).toBe(true);
    expect(canAddAppliance("FREE", 12)).toBe(false);
    expect(canAddAppliance("PRO", 1200)).toBe(true);
  });
});
