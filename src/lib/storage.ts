import { mkdir, writeFile, readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { uploads } from "@/db/schema";
import { HttpError } from "./security";
export const uploadDir = () =>
  path.resolve(process.env.UPLOAD_DIR || "./data/uploads");
export async function storeFile(file: File, householdId: string) {
  if (file.size > 10 * 1024 * 1024 || file.size === 0)
    throw new HttpError(400, "Each file must be between 1 byte and 10 MB.");
  let bytes = Buffer.from(await file.arrayBuffer());
  let mime: string, extension: string;
  if (bytes.subarray(0, 5).toString() === "%PDF-") {
    try {
      const pdf = await PDFDocument.load(bytes);
      if (pdf.getPageCount() > 30) throw new Error("Too many pages");
    } catch {
      throw new HttpError(
        400,
        "Upload an unencrypted, valid PDF of at most 30 pages.",
      );
    }
    mime = "application/pdf";
    extension = "pdf";
  } else {
    try {
      const metadata = await sharp(bytes, {
        limitInputPixels: 40000000,
      }).metadata();
      if (!["jpeg", "png", "webp"].includes(metadata.format || ""))
        throw new Error("Unsupported image format");
      bytes = await sharp(bytes, { limitInputPixels: 40000000 })
        .rotate()
        .resize({
          width: 3000,
          height: 3000,
          fit: "inside",
          withoutEnlargement: true,
        })
        .jpeg({ quality: 92 })
        .toBuffer();
      mime = "image/jpeg";
      extension = "jpg";
    } catch {
      throw new HttpError(400, "Upload a valid JPEG, PNG, WebP, or PDF.");
    }
  }
  const id = randomUUID(),
    filename = `${id}.${extension}`;
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(path.join(uploadDir(), filename), bytes, { flag: "wx" });
  db.insert(uploads)
    .values({
      id,
      householdId,
      filename,
      mime,
      createdAt: new Date().toISOString(),
    })
    .run();
  return { url: `/api/files/${id}`, mime, id };
}
export async function readAsset(url: string) {
  if (
    url.startsWith("/samples/") &&
    /^\/samples\/[a-z0-9-]+\.(svg|png|pdf)$/.test(url)
  ) {
    const data = await readFile(path.join(process.cwd(), "public", url));
    return {
      data,
      mime: url.endsWith(".pdf")
        ? "application/pdf"
        : url.endsWith(".svg")
          ? "image/svg+xml"
          : "image/png",
    };
  }
  const id = url.match(/^\/api\/files\/([a-f0-9-]+)$/)?.[1];
  if (!id) throw new HttpError(400, "Invalid attachment");
  const file = db.select().from(uploads).where(eq(uploads.id, id)).get();
  if (!file) throw new HttpError(404, "Attachment not found");
  return {
    data: await readFile(path.join(uploadDir(), file.filename)),
    mime: file.mime,
  };
}
