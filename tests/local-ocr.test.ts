import { describe, it, expect, vi } from "vitest";
import { createCanvas } from "@napi-rs/canvas";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { extract } from "../src/lib/extraction";
import { parseBillText } from "../src/lib/bill-parser";
const lines = [
  "TAX INVOICE",
  "Brand: LG",
  "Model Number: FHM1408BDL",
  "Serial Number: LG123456",
  "Invoice Date: 20/11/2026",
  "Grand Total: INR 36,990.00",
  "Sold By: Croma",
];
describe("Local bill reading", () => {
  it("parses invoice labels without guessing serial digits or warranty terms", () => {
    expect(parseBillText(lines.join("\n"))).toMatchObject({
      brand: "LG",
      modelNumber: "FHM1408BDL",
      serialNumber: "LG123456",
      purchaseDate: "2026-11-20",
      purchasePrice: 36990,
      retailerName: "Croma",
    });
    expect(
      parseBillText("Subtotal: 100\nTax: 18\nGrand Total: INR 118.00")
        .purchasePrice,
    ).toBe(118);
    expect(parseBillText("Invoice Date: 31/02/2026").purchaseDate).toBeNull();
  });
  it("reads an image bill locally with no API key", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    const canvas = createCanvas(1500, 650),
      ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 1500, 650);
    ctx.fillStyle = "black";
    ctx.font = "36px Arial";
    lines.forEach((line, i) => ctx.fillText(line, 70, 75 + i * 70));
    const result = await extract([
      { data: canvas.toBuffer("image/png"), mime: "image/png" },
    ]);
    expect(result.mode).toBe("local-ocr");
    expect(result.brand).toBe("LG");
    expect(result.purchasePrice).toBe(36990);
    expect(result.purchaseDate).toBe("2026-11-20");
    expect(result.coverages).toEqual([]);
  }, 60000);
  it("reads an invoice PDF text layer without an external service", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    const doc = await PDFDocument.create(),
      font = await doc.embedFont(StandardFonts.Helvetica),
      page = doc.addPage();
    lines.forEach((text, i) =>
      page.drawText(text, { x: 50, y: 760 - i * 40, size: 16, font }),
    );
    const result = await extract([
      { data: Buffer.from(await doc.save()), mime: "application/pdf" },
    ]);
    expect(result.mode).toBe("local-ocr");
    expect(result.serialNumber).toBe("LG123456");
    expect(result.purchasePrice).toBe(36990);
  }, 60000);
});

it("reads a scanned PDF page with no text layer", async () => {
  vi.stubEnv("OPENAI_API_KEY", "");
  vi.stubEnv("GEMINI_API_KEY", "");
  const canvas = createCanvas(1500, 650),
    ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 1500, 650);
  ctx.fillStyle = "black";
  ctx.font = "36px Arial";
  lines.forEach((line, i) => ctx.fillText(line, 70, 75 + i * 70));
  const doc = await PDFDocument.create(),
    image = await doc.embedPng(canvas.toBuffer("image/png"));
  doc
    .addPage([750, 325])
    .drawImage(image, { x: 0, y: 0, width: 750, height: 325 });
  const result = await extract([
    { data: Buffer.from(await doc.save()), mime: "application/pdf" },
  ]);
  expect(result.serialNumber).toBe("LG123456");
  expect(result.purchasePrice).toBe(36990);
}, 60000);
