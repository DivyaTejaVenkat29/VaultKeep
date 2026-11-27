import { z } from "zod";
export const categories = [
  "AC",
  "WASHING_MACHINE",
  "WATER_PURIFIER",
  "REFRIGERATOR",
  "TV",
  "KITCHEN",
  "ELECTRONICS",
  "OTHER",
] as const;
export const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (v) =>
      !Number.isNaN(Date.parse(v)) &&
      new Date(v).toISOString().slice(0, 10) === v,
    "Invalid date",
  );
const safeUrl = z
  .string()
  .max(500)
  .refine((v) => !v || /^https:\/\//.test(v), "Use an HTTPS URL");
const asset = z
  .string()
  .regex(/^\/(api\/files\/[a-f0-9-]+|samples\/[a-z0-9-]+\.(svg|png|pdf))$/)
  .nullable()
  .optional();
export const coverageInput = z.object({
  componentName: z.string().trim().min(1).max(100),
  durationMonths: z.coerce.number().int().min(1).max(600),
  startDate: date.optional(),
});
export const applianceInput = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.enum(categories),
  brand: z.string().trim().min(1).max(80),
  modelNumber: z.string().max(100).default(""),
  serialNumber: z.string().max(100).default(""),
  roomLocation: z.string().trim().min(1).max(80),
  purchaseDate: date,
  purchasePrice: z.coerce.number().finite().min(0).max(1e9),
  currency: z.enum(["INR", "USD", "EUR", "GBP", "AED"]).default("INR"),
  retailerName: z.string().max(150).default(""),
  invoiceImageUrl: asset,
  serialStickerImageUrl: asset,
  productImageUrl: asset,
  brandSupportPhone: z.string().max(50).default(""),
  brandSupportUrl: safeUrl.default(""),
  brandSupportEmail: z.union([z.literal(""), z.string().email()]).default(""),
  notes: z.string().max(5000).default(""),
  extractionConfidence: z.number().min(0).max(1).nullable().optional(),
  rawExtractedJson: z.unknown().optional(),
  coverages: z.array(coverageInput).min(1).max(20),
});
export const serviceInput = z.object({
  serviceDate: date,
  serviceType: z.enum([
    "REPAIR",
    "ROUTINE_SERVICE",
    "AMC_RENEWAL",
    "INSTALLATION",
  ]),
  technicianOrVendor: z.string().trim().min(1).max(150),
  cost: z.coerce.number().min(0).max(1e8),
  notes: z.string().max(5000).default(""),
  receiptImageUrl: asset,
  nextServiceDate: date.nullable().optional(),
});
export type ApplianceInput = z.infer<typeof applianceInput>;
