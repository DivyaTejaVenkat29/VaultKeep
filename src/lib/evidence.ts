import { z } from "zod";
export const evidenceSchema = z.object({
  field: z.enum([
    "brand",
    "category",
    "modelNumber",
    "serialNumber",
    "purchaseDate",
    "purchasePrice",
    "retailerName",
    "coverages",
  ]),
  quote: z.string().min(1).max(1000),
  documentIndex: z.number().int().min(1).max(2),
  page: z.number().int().min(1).nullable(),
});
export function extractionEvidence(raw: unknown) {
  const result = z
    .object({ evidence: z.array(evidenceSchema).max(30) })
    .safeParse(raw);
  return result.success ? result.data.evidence : [];
}
