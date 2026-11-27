import language from "@tesseract.js-data/eng";
import sharp from "sharp";
import { createWorker, PSM, type Worker } from "tesseract.js";
import { createCanvas, DOMMatrix, Path2D, ImageData } from "@napi-rs/canvas";
import { HttpError } from "./security";

let activeJobs = 0;
export async function readLocalDocuments(
  files: { data: Buffer; mime: string }[],
) {
  if (activeJobs >= 2)
    throw new HttpError(
      429,
      "Two bills are already being read. Please try again shortly.",
    );
  activeJobs++;
  let worker: Worker | undefined;
  const warnings: string[] = [],
    texts: string[] = [],
    confidences: number[] = [];
  try {
    const recognize = async (data: Buffer) => {
      if (!worker) {
        worker = await createWorker("eng", 1, {
          langPath: language.langPath,
          cacheMethod: "none",
          gzip: true,
        });
      }
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
      const image = await sharp(data, { limitInputPixels: 40000000 })
        .rotate()
        .resize({ width: 2400, height: 5000, fit: "inside" })
        .flatten({ background: "#fff" })
        .greyscale()
        .normalize()
        .sharpen()
        .png()
        .toBuffer();
      const result = await worker.recognize(image);
      texts.push(result.data.text.slice(0, 30000));
      confidences.push(result.data.confidence / 100);
    };
    for (const file of files) {
      if (file.mime !== "application/pdf") {
        await recognize(file.data);
        continue;
      }
      Object.assign(globalThis, { DOMMatrix, Path2D, ImageData });
      const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
      const task = getDocument({
        data: new Uint8Array(file.data),
        useSystemFonts: true,
        disableFontFace: true,
      });
      const pdf = await task.promise;
      try {
        if (pdf.numPages > 4)
          warnings.push(
            "Only the first four PDF pages were read locally. Check later pages manually.",
          );
        for (let index = 1; index <= Math.min(4, pdf.numPages); index++) {
          const page = await pdf.getPage(index);
          const content = await page.getTextContent();
          const lines: string[] = [];
          let row = "",
            lastY: number | undefined;
          for (const item of content.items) {
            if (!("str" in item)) continue;
            const y = item.transform[5];
            if (lastY !== undefined && Math.abs(y - lastY) > 4) {
              lines.push(row);
              row = "";
            }
            row += (row ? " " : "") + item.str;
            lastY = y;
            if (item.hasEOL) {
              lines.push(row);
              row = "";
              lastY = undefined;
            }
          }
          if (row) lines.push(row);
          const text = lines.join("\n");
          if (text.replace(/\s/g, "").length >= 40) {
            texts.push(text.slice(0, 30000));
            confidences.push(0.9);
          } else {
            const viewport = page.getViewport({ scale: 1 });
            const scale = Math.min(
              2.5,
              2400 / Math.max(viewport.width, viewport.height),
            );
            const scaled = page.getViewport({ scale });
            const canvas = createCanvas(
              Math.ceil(scaled.width),
              Math.ceil(scaled.height),
            );
            await page.render({ canvas: canvas as never, viewport: scaled })
              .promise;
            await recognize(canvas.toBuffer("image/png"));
          }
          page.cleanup();
        }
      } finally {
        await task.destroy();
      }
    }
    return {
      text: texts.join("\n\n").slice(0, 60000),
      confidence: confidences.length ? Math.min(...confidences) : 0,
      warnings,
    };
  } finally {
    if (worker) await worker.terminate();
    activeJobs--;
  }
}
