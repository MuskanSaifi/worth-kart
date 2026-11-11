import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { encodeCode128B } from "@/lib/code128";

const PAGE_W = 595;
const PAGE_H = 842;
const LABEL_W = 288;
const LABEL_H = 432;
const MARGIN = 36;

type LabelInput = {
  awbCode: string;
  courierName: string;
  orderNumber: string;
  paymentMethod: string;
  paymentStatus: string;
  productName: string;
  quantity: number;
  shipTo: {
    name: string;
    phone: string;
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    pincode: string;
  };
  shipFrom: {
    name: string;
    address?: string | null;
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
    phone?: string | null;
  };
  mock?: boolean;
};

function pdfSafe(text: string) {
  return text.replace(/[^\x20-\x7E]/g, (ch) => {
    const map: Record<string, string> = {
      "×": "x",
      "—": "-",
      "–": "-",
      "‘": "'",
      "’": "'",
      "“": '"',
      "”": '"',
    };
    return map[ch] || " ";
  });
}

function wrap(font: PDFFont, text: string, size: number, maxWidth: number): string[] {
  const words = pdfSafe(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [text];
}

function drawBarcode(page: PDFPage, bits: string, x: number, y: number, width: number, height: number) {
  const moduleW = width / bits.length;
  let runStart = 0;
  while (runStart < bits.length) {
    if (bits[runStart] !== "1") {
      runStart += 1;
      continue;
    }
    let runEnd = runStart;
    while (runEnd < bits.length && bits[runEnd] === "1") runEnd += 1;
    page.drawRectangle({
      x: x + runStart * moduleW,
      y,
      width: (runEnd - runStart) * moduleW,
      height,
      color: rgb(0, 0, 0),
    });
    runStart = runEnd;
  }
}

export async function buildShippingLabelPdf(input: LabelInput): Promise<{ bytes: Buffer; filename: string }> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([PAGE_W, PAGE_H]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const originX = MARGIN;
  const originY = PAGE_H - MARGIN - LABEL_H;
  const prepaid =
    input.paymentMethod !== "COD" || input.paymentStatus === "PAID";

  page.drawText("Print on A4, cut along the dashed line, stick on TOP of the box.", {
    x: MARGIN,
    y: PAGE_H - 22,
    size: 10,
    font: bold,
    color: rgb(0.2, 0.15, 0.45),
  });
  page.drawText("Do not cover the barcode with tape. Tape only the edges of the paper.", {
    x: MARGIN,
    y: PAGE_H - 36,
    size: 9,
    font,
    color: rgb(0.35, 0.35, 0.4),
  });

  // Dashed cut box around 4x6 label
  page.drawRectangle({
    x: originX,
    y: originY,
    width: LABEL_W,
    height: LABEL_H,
    borderColor: rgb(0.45, 0.45, 0.5),
    borderWidth: 0.8,
    borderDashArray: [4, 3],
    color: rgb(1, 1, 1),
  });

  const pad = 10;
  const innerLeft = originX + pad;
  const innerRight = originX + LABEL_W - pad;
  const innerW = LABEL_W - pad * 2;
  let y = originY + LABEL_H - 18;

  page.drawText("WORTHKART", {
    x: innerLeft,
    y,
    size: 11,
    font: bold,
    color: rgb(0.36, 0.13, 0.71),
  });
  const payLabel = prepaid ? "PREPAID" : "COD";
  const payW = bold.widthOfTextAtSize(payLabel, 10) + 10;
  page.drawRectangle({
    x: innerRight - payW,
    y: y - 3,
    width: payW,
    height: 16,
    color: prepaid ? rgb(0.05, 0.45, 0.25) : rgb(0.72, 0.25, 0.1),
  });
  page.drawText(payLabel, {
    x: innerRight - payW + 5,
    y: y + 1,
    size: 10,
    font: bold,
    color: rgb(1, 1, 1),
  });

  y -= 16;
  page.drawText(pdfSafe(input.courierName || "Courier"), {
    x: innerLeft,
    y,
    size: 8,
    font,
    color: rgb(0.3, 0.3, 0.35),
  });

  y -= 14;
  const barcodeH = 52;
  const barcodeW = innerW;
  const bits = encodeCode128B(input.awbCode.replace(/[^A-Za-z0-9]/g, "").slice(0, 22) || "WK");
  drawBarcode(page, bits, innerLeft, y - barcodeH, barcodeW, barcodeH);
  y -= barcodeH + 14;
  const awbSize = 16;
  const awbW = bold.widthOfTextAtSize(input.awbCode, awbSize);
  page.drawText(pdfSafe(input.awbCode), {
    x: innerLeft + Math.max(0, (innerW - awbW) / 2),
    y,
    size: awbSize,
    font: bold,
  });

  y -= 12;
  page.drawLine({
    start: { x: innerLeft, y },
    end: { x: innerRight, y },
    thickness: 0.6,
    color: rgb(0.75, 0.75, 0.8),
  });

  y -= 16;
  page.drawText("SHIP TO", {
    x: innerLeft,
    y,
    size: 8,
    font: bold,
    color: rgb(0.36, 0.13, 0.71),
  });
  y -= 16;
  page.drawText(pdfSafe(input.shipTo.name).slice(0, 42), {
    x: innerLeft,
    y,
    size: 13,
    font: bold,
  });
  const addrLines = [
    input.shipTo.line1,
    input.shipTo.line2,
    `${input.shipTo.city}, ${input.shipTo.state} - ${input.shipTo.pincode}`,
    `Phone: ${input.shipTo.phone}`,
  ].filter((l): l is string => !!l && l.trim().length > 0);

  for (const line of addrLines) {
    for (const w of wrap(font, line, 10, innerW)) {
      y -= 13;
      page.drawText(w, { x: innerLeft, y, size: 10, font });
    }
  }

  y -= 12;
  page.drawLine({
    start: { x: innerLeft, y },
    end: { x: innerRight, y },
    thickness: 0.6,
    color: rgb(0.75, 0.75, 0.8),
  });

  y -= 14;
  page.drawText("FROM (pickup)", {
    x: innerLeft,
    y,
    size: 8,
    font: bold,
    color: rgb(0.36, 0.13, 0.71),
  });
  y -= 12;
  const fromBits = [
    input.shipFrom.name,
    input.shipFrom.address,
    [input.shipFrom.city, input.shipFrom.state, input.shipFrom.pincode].filter(Boolean).join(", "),
    input.shipFrom.phone ? `Phone: ${input.shipFrom.phone}` : "",
  ].filter((l): l is string => !!l && l.trim().length > 0);
  for (const line of fromBits) {
    for (const w of wrap(font, line, 8, innerW)) {
      page.drawText(w, { x: innerLeft, y, size: 8, font, color: rgb(0.2, 0.2, 0.25) });
      y -= 11;
    }
  }

  y -= 4;
  page.drawText(pdfSafe(`Order: ${input.orderNumber}`), { x: innerLeft, y, size: 8, font: bold });
  y -= 12;
  for (const w of wrap(font, `${input.productName}  × ${input.quantity}`, 8, innerW)) {
    page.drawText(w, { x: innerLeft, y, size: 8, font });
    y -= 11;
  }

  if (input.mock) {
    y -= 4;
    page.drawText("TEST LABEL - mock courier (localhost)", {
      x: innerLeft,
      y,
      size: 7,
      font,
      color: rgb(0.6, 0.25, 0.1),
    });
  }

  const bytes = await doc.save();
  return {
    bytes: Buffer.from(bytes),
    filename: `WorthKart-Label-${input.awbCode}.pdf`,
  };
}
