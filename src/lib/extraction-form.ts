import { brandSupport } from "./brands";

const categoryNames: Record<string, string> = {
  AC: "Air Conditioner",
  FAN: "Fan",
  STABILIZER: "Voltage Stabilizer",
  WASHING_MACHINE: "Washing Machine",
  WATER_PURIFIER: "Water Purifier",
  REFRIGERATOR: "Refrigerator",
  TV: "TV",
  KITCHEN: "Kitchen Appliance",
  ELECTRONICS: "Electronics",
  OTHER: "Appliance",
};
type Identification = { brand: string; category: string; modelNumber: string };
export function suggestedApplianceName(item: Identification) {
  const brand = item.brand.trim(),
    model = item.modelNumber.trim();
  if (!brand && !model && item.category === "OTHER") return "";
  const label = [brand, categoryNames[item.category] || "Appliance"]
    .filter(Boolean)
    .join(" ");
  return (model ? `${label} - ${model}` : label).slice(0, 120).trim();
}
export function extractionFormDetails(
  previous: Identification & {
    name: string;
    brandSupportPhone: string;
    brandSupportEmail: string;
    brandSupportUrl: string;
  },
  extracted: Identification,
) {
  const brand = extracted.brand.trim() || previous.brand;
  const category =
    extracted.category === "OTHER" ? previous.category : extracted.category;
  const modelNumber = extracted.modelNumber.trim() || previous.modelNumber;
  const support = brandSupport(brand.trim());
  return {
    brand,
    category,
    modelNumber,
    name:
      previous.name.trim() && previous.name !== suggestedApplianceName(previous)
        ? previous.name
        : suggestedApplianceName({ brand, category, modelNumber }),
    brandSupportPhone: previous.brandSupportPhone || support?.phone || "",
    brandSupportEmail: previous.brandSupportEmail || support?.email || "",
    brandSupportUrl: previous.brandSupportUrl || support?.url || "",
  };
}
