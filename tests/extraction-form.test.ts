import { describe, expect, it } from "vitest";
import {
  extractionFormDetails,
  suggestedApplianceName,
} from "../src/lib/extraction-form";
import { brandSupport } from "../src/lib/brands";
const empty = {
  name: "",
  brand: "",
  category: "OTHER",
  modelNumber: "",
  brandSupportPhone: "",
  brandSupportEmail: "",
  brandSupportUrl: "",
};
describe("Extracted form details", () => {
  it("suggests an appliance name and populates known support details", () => {
    const result = extractionFormDetails(empty, {
      brand: "LG",
      category: "REFRIGERATOR",
      modelNumber: "GL-S292SPZY",
    });
    expect(result.name).toBe("LG Refrigerator - GL-S292SPZY");
    expect(result.brandSupportUrl).toBe(brandSupport("LG")?.url);
  });
  it("preserves a custom name, category and support override when extraction is incomplete", () => {
    const previous = {
      ...empty,
      name: "Kitchen fridge",
      brand: "LG",
      category: "REFRIGERATOR",
      modelNumber: "GL-S292SPZY",
      brandSupportPhone: "12345",
      brandSupportEmail: "custom@example.com",
      brandSupportUrl: "https://example.com/service",
    };
    const result = extractionFormDetails(previous, {
      brand: "",
      category: "OTHER",
      modelNumber: "",
    });
    expect(result).toMatchObject(previous);
  });
  it("does not invent a name or support contact without usable evidence", () => {
    expect(
      extractionFormDetails(empty, {
        brand: "",
        category: "OTHER",
        modelNumber: "",
      }),
    ).toEqual(empty);
    expect(
      suggestedApplianceName({ brand: "", category: "TV", modelNumber: "" }),
    ).toBe("TV");
    expect(
      extractionFormDetails(empty, {
        brand: "Unknown brand",
        category: "TV",
        modelNumber: "",
      }).brandSupportUrl,
    ).toBe("");
  });
});
