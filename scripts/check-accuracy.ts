import { config } from "dotenv";
import { createCanvas } from "@napi-rs/canvas";
config({ path: ".env.local" });
config({ path: ".env" });
async function main() {
  if (!process.env.OPENAI_API_KEY?.trim())
    throw new Error(
      "Set OPENAI_API_KEY to run this optional live synthetic test.",
    );
  const { extract } = await import("../src/lib/extraction");
  const { sqlite } = await import("../src/db");
  for (const product of [
    { label: "Ceiling Fan", expected: "FAN" },
    { label: "Voltage Stabilizer for Air Conditioner", expected: "STABILIZER" },
    { label: "Refrigerator", expected: "REFRIGERATOR" },
  ]) {
    const canvas = createCanvas(1600, 650),
      ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 1600, 650);
    ctx.fillStyle = "black";
    ctx.font = "32px Arial";
    [
      "SYNTHETIC TEST RECEIPT - NOT A REAL PURCHASE",
      "Brand: ExampleBrand",
      `Product: ${product.label}`,
      "Model: TEST-100",
      "Invoice Date: 04-11-2024",
      "Total: INR 26000.00",
      "Extended warranty: 12 months after 24 months standard",
    ].forEach((line, i) => ctx.fillText(line, 40, 65 + i * 75));
    try {
      const result = await extract([
        { data: canvas.toBuffer("image/png"), mime: "image/png" },
      ]);
      console.log(
        JSON.stringify({
          syntheticProduct: product.label,
          category: result.category,
          purchaseDate: result.purchaseDate,
          evidenceCount: "evidence" in result ? result.evidence.length : 0,
          coverages: result.coverages,
        }),
      );
      if (result.category !== product.expected) process.exitCode = 1;
    } catch (e) {
      const error = e as { status?: number; code?: string; name?: string };
      console.log(
        JSON.stringify({
          success: false,
          status: error.status,
          code: error.code,
          type: error.name,
        }),
      );
      process.exitCode = 1;
    }
  }
  sqlite.close();
}
main();
