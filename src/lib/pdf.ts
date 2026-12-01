import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import sharp from "sharp";
import { Appliance } from "./vault";
import { readAsset } from "./storage";
import { claimReadiness } from "./readiness";
import { dateLabel, coverageBasisLabel } from "./warranty";
export async function claimPacket(item: Appliance) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${item.name} - Warranty Claim Packet`);
  pdf.setAuthor("VaultKeep");
  const font = await pdf.embedFont(StandardFonts.Helvetica),
    bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([595, 842]),
    y = 785;
  const clean = (s: string) => s.replace(/[^\x20-\x7E\n]/g, " ");
  const line = (text: string, size = 11, strong = false) => {
    const words = clean(text)
      .split(/\s+/)
      .flatMap((word) => {
        const chunks: string[] = [];
        let chunk = "";
        for (const character of word) {
          if (
            (strong ? bold : font).widthOfTextAtSize(chunk + character, size) >
            495
          ) {
            chunks.push(chunk);
            chunk = character;
          } else chunk += character;
        }
        if (chunk) chunks.push(chunk);
        return chunks;
      });
    let row = "";
    for (const word of words) {
      if (
        (strong ? bold : font).widthOfTextAtSize(`${row} ${word}`, size) >
          495 &&
        row
      ) {
        draw(row, size, strong);
        row = word;
      } else row += (row ? " " : "") + word;
    }
    draw(row, size, strong);
  };
  const draw = (text: string, size: number, strong: boolean) => {
    if (y < 65) {
      page = pdf.addPage([595, 842]);
      y = 785;
    }
    page.drawText(text, {
      x: 48,
      y,
      size,
      font: strong ? bold : font,
      color: rgb(0.1, 0.17, 0.22),
    });
    y -= size + 9;
  };
  const wrapCell = (text: string, width: number, size: number) => {
    const lines: string[] = [];
    let current = "";
    for (const character of clean(text)) {
      if (
        character === "\n" ||
        font.widthOfTextAtSize(current + character, size) > width
      ) {
        lines.push(current);
        current = character === "\n" ? "" : character;
      } else current += character;
    }
    lines.push(current);
    return lines;
  };
  const tableRow = (cells: string[], widths: number[], heading = false) => {
    const size = 9;
    const wrapped = cells.map((cell, i) =>
      wrapCell(cell, widths[i] - 18, size),
    );
    const height = Math.max(...wrapped.map((lines) => lines.length)) * 13 + 15;
    if (y - height < 65) {
      page = pdf.addPage([595, 842]);
      y = 785;
    }
    page.drawRectangle({
      x: 48,
      y: y - height,
      width: 499,
      height,
      color: heading ? rgb(0.16, 0.32, 0.29) : rgb(0.96, 0.97, 0.95),
      borderColor: rgb(0.87, 0.9, 0.86),
      borderWidth: 0.5,
    });
    let x = 48;
    wrapped.forEach((lines, i) => {
      lines.forEach((text, j) =>
        page.drawText(text, {
          x: x + 9,
          y: y - 15 - j * 13,
          size,
          font: heading ? bold : font,
          color: heading ? rgb(1, 1, 1) : rgb(0.16, 0.24, 0.22),
        }),
      );
      x += widths[i];
    });
    y -= height;
  };
  line("VAULTKEEP", 13, true);
  line("APPLIANCE WARRANTY & SERVICE CLAIM PACKET", 16, true);
  y -= 15;
  if (item.reviewStatus === "PENDING_REVIEW")
    line(
      "PENDING REVIEW: Purchase details and coverage have not been verified.",
      10,
      true,
    );
  line("CLAIM PREPARATION CHECKLIST", 12, true);
  for (const check of claimReadiness(item))
    line(`${check.ready ? "Complete" : "Missing"}: ${check.label}`, 9);
  line(
    "Preparation checklist only; coverage and claim acceptance depend on brand terms.",
    9,
  );
  for (const [key, value] of Object.entries({
    Appliance: item.name,
    Room: item.roomLocation,
    Brand: item.brand,
    "Model number": item.modelNumber,
    "Serial number": item.serialNumber,
    "Purchase date": `${dateLabel(item.purchaseDate)}${item.purchaseDateVerified ? "" : " (not verified)"}`,
    Retailer: item.retailerName,
    "Purchase price": `${item.currency} ${item.purchasePrice.toFixed(2)}`,
  }))
    tableRow([key, value || "Not recorded"], [135, 364]);
  y -= 15;
  line("COMPONENT WARRANTY COVERAGE", 13, true);
  tableRow(
    ["Component", "Term", "Expiry date", "Status"],
    [191, 65, 115, 128],
    true,
  );
  for (const c of item.coverages)
    tableRow(
      [
        `${c.componentName}\n${coverageBasisLabel(c)}\nFrom ${dateLabel(c.startDate)}`,
        `${c.durationMonths}\nmonths`,
        dateLabel(c.endDate),
        c.isEstimate ? "ESTIMATE\nNot verified" : c.status.replaceAll("_", " "),
      ],
      [191, 65, 115, 128],
    );
  y -= 15;
  line(
    "Warranty dates are estimated from your purchase date - verify exact terms with brand support.",
    9,
  );
  y -= 15;
  if (y < 150) {
    page = pdf.addPage([595, 842]);
    y = 785;
  }
  line("SERVICE HISTORY", 13, true);
  if (!item.services.length) line("No service visits recorded.");
  for (const s of item.services) {
    tableRow(
      [
        dateLabel(s.serviceDate),
        `${s.serviceType.replaceAll("_", " ")}\n${s.technicianOrVendor}`,
        `${item.currency} ${s.cost.toFixed(2)}`,
      ],
      [100, 290, 109],
    );
    y -= 12;
    line(s.notes || "No additional notes.", 10);
  }
  if (item.notes) {
    y -= 10;
    line("OWNER NOTES", 13, true);
    line(item.notes);
  }
  for (const [label, url] of [
    ["INVOICE / BILL", item.invoiceImageUrl],
    ["SERIAL-NUMBER STICKER", item.serialStickerImageUrl],
  ] as const) {
    if (!url) continue;
    const { data, mime } = await readAsset(url);
    if (mime === "application/pdf") {
      const source = await PDFDocument.load(data);
      for (const copied of await pdf.copyPages(source, source.getPageIndices()))
        pdf.addPage(copied);
      continue;
    }
    page = pdf.addPage([595, 842]);
    y = 785;
    line(label, 14, true);
    const bytes = await sharp(data, { limitInputPixels: 40000000 })
      .png()
      .toBuffer();
    const img = await pdf.embedPng(bytes);
    const fit = img.scale(Math.min(499 / img.width, 680 / img.height));
    page.drawImage(img, {
      x: (595 - fit.width) / 2,
      y: 70 + (680 - fit.height) / 2,
      width: fit.width,
      height: fit.height,
    });
  }
  pdf
    .getPages()
    .forEach((p, i) =>
      p.drawText(
        `VaultKeep | Generated ${new Date().toISOString().slice(0, 10)} | ${i + 1} / ${pdf.getPageCount()}`,
        { x: 48, y: 28, size: 8, font, color: rgb(0.4, 0.45, 0.5) },
      ),
    );
  return pdf.save();
}
