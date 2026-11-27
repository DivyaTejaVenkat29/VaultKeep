import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";
import { categories, date } from "./validation";
export const extractionSchema = z.object({
  brand: z.string(),
  category: z.enum(categories),
  modelNumber: z.string(),
  serialNumber: z.string(),
  purchaseDate: date.nullable(),
  purchasePrice: z.number().nonnegative().nullable(),
  currency: z.enum(["INR", "USD", "EUR", "GBP", "AED"]),
  retailerName: z.string(),
  coverages: z.array(
    z.object({
      componentName: z.string(),
      durationMonths: z.number().int().min(1).max(600),
    }),
  ),
  confidence: z.number().min(0).max(1),
  warnings: z.array(z.string()),
});
export function fallbackExtract(text = "") {
  const field = (label: string) =>
    text
      .match(new RegExp(`(?:^|\\n)${label}\\s*[:=]\\s*([^\\n]+)`, "i"))?.[1]
      .trim() || "";
  const rawDate = field("purchaseDate");
  const price = Number(field("purchasePrice").replace(/,/g, ""));
  return extractionSchema.parse({
    brand: field("brand"),
    category: categories.includes(
      field("category") as (typeof categories)[number],
    )
      ? field("category")
      : "OTHER",
    modelNumber: field("modelNumber"),
    serialNumber: field("serialNumber"),
    purchaseDate: date.safeParse(rawDate).success ? rawDate : null,
    purchasePrice:
      field("purchasePrice") && Number.isFinite(price) && price >= 0
        ? price
        : null,
    currency: ["INR", "USD", "EUR", "GBP", "AED"].includes(field("currency"))
      ? field("currency")
      : "INR",
    retailerName: field("retailerName"),
    coverages: [],
    confidence: 0,
    warnings: [
      "Offline mode: image contents have not been read. Enter or verify all details and warranty terms manually.",
    ],
  });
}
export async function extract(
  files: { data: Buffer; mime: string }[],
  text = "",
) {
  if (!process.env.OPENAI_API_KEY)
    return { mode: "offline", ...fallbackExtract(text) };
  const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    timeout: 60000,
    maxRetries: 1,
  });
  const content: OpenAI.Responses.ResponseInputContent[] = [
    {
      type: "input_text",
      text: `Extract invoice and serial sticker fields. Never invent unreadable characters; leave unknown strings empty and unknown dates/prices null. Dates YYYY-MM-DD. Warranty periods from explicit evidence only; explain uncertainty in warnings. Suggested coverage is not verified manufacturer policy. Text: ${text.slice(0, 20000)}`,
    },
  ];
  for (const file of files) {
    if (file.mime === "application/pdf")
      content.push({
        type: "input_file",
        filename: "invoice.pdf",
        file_data: `data:application/pdf;base64,${file.data.toString("base64")}`,
      });
    else
      content.push({
        type: "input_image",
        image_url: `data:${file.mime};base64,${file.data.toString("base64")}`,
        detail: "high",
      });
  }
  const format = zodResponseFormat(
    extractionSchema,
    "appliance_extraction",
  ).json_schema;
  const response = await client.responses.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    input: [{ role: "user", content }],
    text: {
      format: {
        type: "json_schema",
        name: format.name,
        schema: format.schema!,
        strict: true,
      },
    },
    store: false,
  });
  return {
    mode: "vision",
    ...extractionSchema.parse(JSON.parse(response.output_text)),
  };
}
