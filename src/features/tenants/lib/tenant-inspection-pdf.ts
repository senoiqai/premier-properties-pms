import {
  getInvoiceBranchBrand,
  type InvoiceBranchBrand,
} from "@/features/finance/lib/invoice-branding";
import {
  TENANT_INSPECTION_PHOTO_CATEGORIES,
  formatInspectionDateTimeUk,
  formatInspectionPhone,
  type TenantInspectionRecord,
} from "@/features/tenants/lib/tenant-inspections-types";

/**
 * Pure TypeScript multi-page PDF 1.4 generator for Completed Tenant Inspection Reports.
 *
 * Supports:
 * - Branch branding (Premier Properties Stratford, Premier Properties Woodford, Aymont Property)
 * - Property address, tenant details, inspection date/time, maintenance notes
 * - Real embedded JPEG XObject images (/DCTDecode) for uploaded inspection photos
 *   and the tenant's drawn electronic signature
 * - Automatic multi-page flow with continuation headers and Page X of Y footers.
 */

const PAGE_W = 595.28; // A4 width pt
const PAGE_H = 841.89; // A4 height pt
const MARGIN_X = 42;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const FOOTER_SAFE_Y = 66;

type Rgb = [number, number, number];

interface EmbeddedJpegImage {
  name: string; // e.g. "Im1"
  bytes: Uint8Array;
  width: number;
  height: number;
}

const WHITE: Rgb = [1, 1, 1];
const DARK_TEXT: Rgb = [0.11, 0.14, 0.18];
const MUTED_TEXT: Rgb = [0.4, 0.44, 0.5];
const BORDER_LIGHT: Rgb = [0.87, 0.85, 0.81];
const SOFT_BG: Rgb = [0.98, 0.975, 0.96];

function rgbStr(c: Rgb): string {
  return `${c[0].toFixed(3)} ${c[1].toFixed(3)} ${c[2].toFixed(3)}`;
}

function pdfText(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    const code = raw.charCodeAt(i);
    if (ch === "\\") out += "\\\\";
    else if (ch === "(") out += "\\(";
    else if (ch === ")") out += "\\)";
    else if (code === 0x00a3) out += "\\243";
    else if (code === 0x2013) out += "\\226";
    else if (code === 0x2014) out += "\\227";
    else if (code === 0x00b7) out += "\\267";
    else if (code === 0x2018 || code === 0x2019) out += "'";
    else if (code === 0x201c || code === 0x201d) out += '"';
    else if (code >= 32 && code <= 126) out += ch;
    else out += " ";
  }
  return `(${out})`;
}

function estimateTextWidth(text: string, fontSize: number, bold = false): number {
  return text.length * fontSize * (bold ? 0.56 : 0.52);
}

function wrapText(text: string, maxWidthPt: number, fontSize: number, bold = false): string[] {
  const paragraphs = text.replace(/\r\n/g, "\n").split("\n");
  const lines: string[] = [];
  const approxChars = Math.max(14, Math.floor(maxWidthPt / (fontSize * (bold ? 0.56 : 0.52))));

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = "";
    for (const word of words) {
      if (!current) current = word;
      else if (current.length + 1 + word.length <= approxChars) current = `${current} ${word}`;
      else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines.length > 0 ? lines : [""];
}

class ReportCanvas {
  private ops: string[] = [];

  rect(x: number, yBottom: number, w: number, h: number, fill?: Rgb, stroke?: Rgb, lineWidth = 0.8) {
    this.ops.push("q");
    if (fill) this.ops.push(`${rgbStr(fill)} rg`);
    if (stroke) {
      this.ops.push(`${rgbStr(stroke)} RG`);
      this.ops.push(`${lineWidth.toFixed(2)} w`);
    }
    this.ops.push(`${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
    if (fill && stroke) this.ops.push("B");
    else if (fill) this.ops.push("f");
    else if (stroke) this.ops.push("S");
    this.ops.push("Q");
  }

  line(x1: number, y1: number, x2: number, y2: number, stroke: Rgb, lineWidth = 0.8) {
    this.ops.push("q");
    this.ops.push(`${rgbStr(stroke)} RG`);
    this.ops.push(`${lineWidth.toFixed(2)} w`);
    this.ops.push(`${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
    this.ops.push("Q");
  }

  text(
    str: string,
    x: number,
    yBaseline: number,
    size: number,
    color: Rgb,
    bold = false,
    align: "left" | "right" = "left"
  ) {
    const fontKey = bold ? "/F2" : "/F1";
    const drawX = align === "right" ? x - estimateTextWidth(str, size, bold) : x;
    this.ops.push("BT");
    this.ops.push(`${fontKey} ${size.toFixed(1)} Tf`);
    this.ops.push(`${rgbStr(color)} rg`);
    this.ops.push(`1 0 0 1 ${drawX.toFixed(2)} ${yBaseline.toFixed(2)} Tm`);
    this.ops.push(`${pdfText(str)} Tj`);
    this.ops.push("ET");
  }

  image(name: string, x: number, yBottom: number, w: number, h: number) {
    this.ops.push("q");
    this.ops.push(`${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${yBottom.toFixed(2)} cm`);
    this.ops.push(`/${name} Do`);
    this.ops.push("Q");
  }

  buildStream(): string {
    return this.ops.join("\n");
  }
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Converts any browser image data URL (PNG, JPG, WEBP, SVG) into a clean
 * baseline JPEG Uint8Array with known pixel dimensions for PDF /DCTDecode embedding.
 */
async function rasterizeDataUrlToJpeg(
  dataUrl: string,
  maxWidth = 720,
  maxHeight = 520
): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return null;
  }
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      try {
        const naturalW = Math.max(1, img.naturalWidth || 400);
        const naturalH = Math.max(1, img.naturalHeight || 300);
        const scale = Math.min(1, maxWidth / naturalW, maxHeight / naturalH);
        const targetW = Math.max(1, Math.round(naturalW * scale));
        const targetH = Math.max(1, Math.round(naturalH * scale));

        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }
        // Fill white background so transparent PNGs/signatures render crisply
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.84);
        const base64 = jpegDataUrl.split(",")[1];
        if (!base64) {
          resolve(null);
          return;
        }
        resolve({
          bytes: base64ToUint8Array(base64),
          width: targetW,
          height: targetH,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function drawHeader(
  canvas: ReportCanvas,
  brand: InvoiceBranchBrand,
  inspection: TenantInspectionRecord
): number {
  const headerH = 92;
  const bottom = PAGE_H - headerH;
  canvas.rect(0, bottom, PAGE_W, headerH, brand.primaryRgb);
  canvas.rect(0, bottom - 4, PAGE_W, 4, brand.accentRgb);

  canvas.text(brand.displayName.toUpperCase(), MARGIN_X, bottom + 58, 14, WHITE, true);
  canvas.text(brand.companyLegalName, MARGIN_X, bottom + 43, 8.5, brand.accentRgb, true);
  canvas.text(
    `${brand.officeAddressLine1}, ${brand.officeAddressLine2}`,
    MARGIN_X,
    bottom + 28,
    8,
    [0.86, 0.89, 0.93]
  );
  canvas.text(`${brand.phone}  ·  ${brand.email}`, MARGIN_X, bottom + 15, 8, [0.86, 0.89, 0.93]);

  canvas.text("TENANT INSPECTION REPORT", PAGE_W - MARGIN_X, bottom + 56, 13, WHITE, true, "right");
  canvas.text(
    `Ref: ${inspection.reference}`,
    PAGE_W - MARGIN_X,
    bottom + 39,
    9.5,
    brand.accentRgb,
    true,
    "right"
  );
  canvas.text(
    `Status: ${inspection.status}`,
    PAGE_W - MARGIN_X,
    bottom + 23,
    8.5,
    [0.86, 0.89, 0.93],
    false,
    "right"
  );

  return bottom - 22;
}

function drawContinuationHeader(
  canvas: ReportCanvas,
  brand: InvoiceBranchBrand,
  inspection: TenantInspectionRecord
): number {
  const barH = 40;
  const bottom = PAGE_H - barH;
  canvas.rect(0, bottom, PAGE_W, barH, brand.primaryRgb);
  canvas.rect(0, bottom - 3, PAGE_W, 3, brand.accentRgb);
  canvas.text(brand.displayName.toUpperCase(), MARGIN_X, bottom + 16, 10.5, WHITE, true);
  canvas.text(
    `Tenant Inspection Report · ${inspection.reference} (Continued)`,
    PAGE_W - MARGIN_X,
    bottom + 16,
    9,
    brand.accentRgb,
    true,
    "right"
  );
  return bottom - 20;
}

function drawFooter(
  canvas: ReportCanvas,
  brand: InvoiceBranchBrand,
  generatedLabel: string,
  pageNumber: number,
  totalPages: number
) {
  canvas.line(MARGIN_X, 48, PAGE_W - MARGIN_X, 48, BORDER_LIGHT, 0.75);
  canvas.text(
    `${brand.companyLegalName}  ·  Report Generated: ${generatedLabel}`,
    MARGIN_X,
    32,
    7.5,
    MUTED_TEXT
  );
  canvas.text(
    `Page ${pageNumber} of ${totalPages}`,
    PAGE_W - MARGIN_X,
    32,
    7.5,
    MUTED_TEXT,
    false,
    "right"
  );
}

export function buildTenantInspectionPdfBytes(
  inspection: TenantInspectionRecord,
  embeddedPhotos: Record<string, EmbeddedJpegImage>,
  embeddedSignature: EmbeddedJpegImage | null
): Uint8Array {
  const brand = getInvoiceBranchBrand(inspection.branchId, inspection.branchName);
  const generatedLabel = formatInspectionDateTimeUk(new Date().toISOString());

  const pages: ReportCanvas[] = [];
  let canvas = new ReportCanvas();
  pages.push(canvas);

  const nextPage = (): number => {
    canvas = new ReportCanvas();
    pages.push(canvas);
    return drawContinuationHeader(canvas, brand, inspection);
  };

  let y = drawHeader(canvas, brand, inspection);

  // ── Section 1: Property & Tenant Details ──────────────────────────────────
  const phoneDisplay = formatInspectionPhone(
    inspection.tenantPhoneCountryCode,
    inspection.tenantPhone
  );

  const addrLines = wrapText(inspection.propertyAddress, CONTENT_W - 140, 9.5);
  const infoH = 98 + Math.max(0, addrLines.length - 1) * 13;
  const infoBottom = y - infoH;

  canvas.rect(MARGIN_X, infoBottom, CONTENT_W, infoH, SOFT_BG, BORDER_LIGHT, 0.75);
  canvas.rect(MARGIN_X, infoBottom + infoH - 22, CONTENT_W, 22, brand.tintRgb);
  canvas.text(
    "1. PROPERTY & TENANT INFORMATION",
    MARGIN_X + 10,
    infoBottom + infoH - 14,
    8.5,
    brand.primaryRgb,
    true
  );

  let iy = infoBottom + infoH - 36;
  canvas.text("Property Address:", MARGIN_X + 10, iy, 8.5, MUTED_TEXT, true);
  for (const line of addrLines.slice(0, 3)) {
    canvas.text(line, MARGIN_X + 115, iy, 9, DARK_TEXT, true);
    iy -= 13;
  }

  const col2X = MARGIN_X + CONTENT_W * 0.52;
  iy -= 4;
  canvas.text("Tenant Name:", MARGIN_X + 10, iy, 8.5, MUTED_TEXT, true);
  canvas.text(
    `${inspection.tenantName} (${inspection.tenantCode})`,
    MARGIN_X + 115,
    iy,
    9,
    DARK_TEXT
  );
  canvas.text("Inspection Date:", col2X, iy, 8.5, MUTED_TEXT, true);
  canvas.text(
    formatInspectionDateTimeUk(inspection.inspectionDateTime),
    col2X + 90,
    iy,
    9,
    DARK_TEXT,
    true
  );

  iy -= 15;
  canvas.text("Tenant Email:", MARGIN_X + 10, iy, 8.5, MUTED_TEXT, true);
  canvas.text(inspection.tenantEmail, MARGIN_X + 115, iy, 9, DARK_TEXT);
  canvas.text("Submitted:", col2X, iy, 8.5, MUTED_TEXT, true);
  canvas.text(
    formatInspectionDateTimeUk(inspection.submittedAt),
    col2X + 90,
    iy,
    9,
    DARK_TEXT
  );

  iy -= 15;
  canvas.text("Tenant Phone:", MARGIN_X + 10, iy, 8.5, MUTED_TEXT, true);
  canvas.text(phoneDisplay, MARGIN_X + 115, iy, 9, DARK_TEXT);
  canvas.text("Branch:", col2X, iy, 8.5, MUTED_TEXT, true);
  canvas.text(brand.displayName, col2X + 90, iy, 9, DARK_TEXT);

  y = infoBottom - 16;

  // ── Section 2: Maintenance Issues & Notes ─────────────────────────────────
  const notesText = inspection.maintenanceNotes.trim() || "None";
  const noteLines = wrapText(notesText, CONTENT_W - 24, 9).slice(0, 24);
  const notesH = Math.max(54, 34 + noteLines.length * 13);
  if (y - notesH < FOOTER_SAFE_Y) {
    y = nextPage();
  }
  const notesBottom = y - notesH;
  canvas.rect(MARGIN_X, notesBottom, CONTENT_W, notesH, WHITE, BORDER_LIGHT, 0.75);
  canvas.rect(MARGIN_X, notesBottom + notesH - 22, CONTENT_W, 22, brand.tintRgb);
  canvas.text(
    "2. MAINTENANCE ISSUES & NOTES",
    MARGIN_X + 10,
    notesBottom + notesH - 14,
    8.5,
    brand.primaryRgb,
    true
  );

  let ny = notesBottom + notesH - 36;
  for (const line of noteLines) {
    canvas.text(line, MARGIN_X + 12, ny, 9, DARK_TEXT);
    ny -= 13;
  }

  y = notesBottom - 18;

  // ── Section 3: Uploaded Inspection Photos (2-up grid, multi-page) ─────────
  if (y - 36 < FOOTER_SAFE_Y) {
    y = nextPage();
  }
  canvas.rect(MARGIN_X, y - 22, CONTENT_W, 22, brand.primaryRgb);
  canvas.text(
    `3. INSPECTION PHOTOS & ATTACHMENTS (${inspection.photos.length})`,
    MARGIN_X + 10,
    y - 14,
    8.5,
    WHITE,
    true
  );
  y -= 32;

  const colGap = 14;
  const cardW = (CONTENT_W - colGap) / 2;
  const imgBoxH = 132;
  const cardH = imgBoxH + 38;

  for (const catMeta of TENANT_INSPECTION_PHOTO_CATEGORIES) {
    const catPhotos = inspection.photos.filter((p) => p.category === catMeta.id);
    if (catPhotos.length === 0) continue;

    if (y - 24 < FOOTER_SAFE_Y) {
      y = nextPage();
    }
    canvas.text(
      `${catMeta.label} (${catPhotos.length})`,
      MARGIN_X,
      y - 10,
      9,
      brand.primaryRgb,
      true
    );
    y -= 18;

    for (let i = 0; i < catPhotos.length; i += 2) {
      if (y - cardH < FOOTER_SAFE_Y) {
        y = nextPage();
      }
      const pair = catPhotos.slice(i, i + 2);
      for (let c = 0; c < pair.length; c += 1) {
        const photo = pair[c];
        const cardX = MARGIN_X + c * (cardW + colGap);
        const cardBottom = y - cardH;
        canvas.rect(cardX, cardBottom, cardW, cardH, SOFT_BG, BORDER_LIGHT, 0.75);

        const imgObj = embeddedPhotos[photo.id];
        if (imgObj) {
          const pad = 6;
          const maxW = cardW - pad * 2;
          const maxH = imgBoxH - pad * 2;
          const scale = Math.min(maxW / imgObj.width, maxH / imgObj.height);
          const drawW = imgObj.width * scale;
          const drawH = imgObj.height * scale;
          const drawX = cardX + (cardW - drawW) / 2;
          const drawY = cardBottom + 36 + (imgBoxH - drawH) / 2;
          canvas.image(imgObj.name, drawX, drawY, drawW, drawH);
        } else {
          canvas.text("Image attached", cardX + 12, cardBottom + 90, 8.5, MUTED_TEXT);
        }

        const labelStr = `${catMeta.shortLabel}: ${photo.fileName}`.slice(0, 44);
        canvas.text(labelStr, cardX + 8, cardBottom + 20, 8, DARK_TEXT, true);
        canvas.text(photo.fileSize, cardX + 8, cardBottom + 8, 7.5, MUTED_TEXT);
      }
      y -= cardH + 10;
    }
    y -= 4;
  }

  // ── Section 4: Tenant Electronic Signature ────────────────────────────────
  const sigBoxH = 114;
  if (y - sigBoxH < FOOTER_SAFE_Y) {
    y = nextPage();
  }
  const sigBottom = y - sigBoxH;
  canvas.rect(MARGIN_X, sigBottom, CONTENT_W, sigBoxH, WHITE, BORDER_LIGHT, 0.75);
  canvas.rect(MARGIN_X, sigBottom + sigBoxH - 22, CONTENT_W, 22, brand.tintRgb);
  canvas.text(
    "4. TENANT ELECTRONIC SIGNATURE",
    MARGIN_X + 10,
    sigBottom + sigBoxH - 14,
    8.5,
    brand.primaryRgb,
    true
  );

  canvas.text("Signed By:", MARGIN_X + 12, sigBottom + 66, 8.5, MUTED_TEXT, true);
  canvas.text(inspection.signatureName || inspection.tenantName, MARGIN_X + 76, sigBottom + 66, 10, DARK_TEXT, true);

  canvas.text("Signed On:", MARGIN_X + 12, sigBottom + 48, 8.5, MUTED_TEXT, true);
  canvas.text(
    formatInspectionDateTimeUk(inspection.submittedAt ?? inspection.inspectionDateTime),
    MARGIN_X + 76,
    sigBottom + 48,
    9,
    DARK_TEXT
  );

  const sigImgX = MARGIN_X + CONTENT_W * 0.5;
  const sigImgW = CONTENT_W * 0.46;
  const sigImgH = 68;
  canvas.rect(sigImgX, sigBottom + 14, sigImgW, sigImgH, SOFT_BG, BORDER_LIGHT, 0.6);

  if (embeddedSignature) {
    const scale = Math.min(
      (sigImgW - 12) / embeddedSignature.width,
      (sigImgH - 12) / embeddedSignature.height
    );
    const drawW = embeddedSignature.width * scale;
    const drawH = embeddedSignature.height * scale;
    canvas.image(
      embeddedSignature.name,
      sigImgX + (sigImgW - drawW) / 2,
      sigBottom + 14 + (sigImgH - drawH) / 2,
      drawW,
      drawH
    );
  } else {
    canvas.text("Electronic Signature Recorded", sigImgX + 14, sigBottom + 44, 8.5, MUTED_TEXT);
  }

  // Footers across all pages
  const totalPages = pages.length;
  for (let i = 0; i < totalPages; i += 1) {
    drawFooter(pages[i], brand, generatedLabel, i + 1, totalPages);
  }

  // ── Assemble PDF 1.4 binary with embedded JPEG XObjects ───────────────────
  // Object IDs:
  //   1: Catalog
  //   2: Pages
  //   3: Font F1 (Helvetica)
  //   4: Font F2 (Helvetica-Bold)
  //   5 .. 5+M-1: Image XObjects
  //   Following pairs: Page + Content stream
  const allImages: EmbeddedJpegImage[] = [
    ...Object.values(embeddedPhotos),
    ...(embeddedSignature ? [embeddedSignature] : []),
  ];

  const encoder = new TextEncoder();
  const firstPageObjId = 5 + allImages.length;
  const pageObjRefs = pages.map((_, idx) => `${firstPageObjId + idx * 2} 0 R`).join(" ");

  const xObjectDict =
    allImages.length > 0
      ? ` /XObject << ${allImages.map((img, idx) => `/${img.name} ${5 + idx} 0 R`).join(" ")} >>`
      : "";

  const header = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
  const parts: Uint8Array[] = [encoder.encode(header)];
  let offset = parts[0].length;
  const offsets: number[] = [0];

  const pushTextObj = (str: string) => {
    offsets.push(offset);
    const b = encoder.encode(str);
    parts.push(b);
    offset += b.length;
  };

  const pushBinaryImageObj = (objId: number, img: EmbeddedJpegImage) => {
    offsets.push(offset);
    const prefix = encoder.encode(
      `${objId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.length} >>\nstream\n`
    );
    const suffix = encoder.encode("\nendstream\nendobj\n");
    parts.push(prefix, img.bytes, suffix);
    offset += prefix.length + img.bytes.length + suffix.length;
  };

  pushTextObj("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  pushTextObj(`2 0 obj\n<< /Type /Pages /Kids [${pageObjRefs}] /Count ${totalPages} >>\nendobj\n`);
  pushTextObj(
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n"
  );
  pushTextObj(
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n"
  );

  for (let i = 0; i < allImages.length; i += 1) {
    pushBinaryImageObj(5 + i, allImages[i]);
  }

  for (let idx = 0; idx < totalPages; idx += 1) {
    const pageObjId = firstPageObjId + idx * 2;
    const contentObjId = pageObjId + 1;
    const streamContent = pages[idx].buildStream();
    const streamLen = encoder.encode(streamContent).length;

    pushTextObj(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xObjectDict} >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );
    pushTextObj(
      `${contentObjId} 0 obj\n<< /Length ${streamLen} >>\nstream\n${streamContent}\nendstream\nendobj\n`
    );
  }

  const totalObjCount = offsets.length - 1;
  const xrefStart = offset;
  let xref = `xref\n0 ${totalObjCount + 1}\n`;
  xref += "0000000000 65535 f \n";
  for (let i = 1; i <= totalObjCount; i += 1) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  const trailer =
    `${xref}trailer\n<< /Size ${totalObjCount + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  parts.push(encoder.encode(trailer));

  const totalLen = parts.reduce((sum, p) => sum + p.length, 0);
  const result = new Uint8Array(totalLen);
  let cursor = 0;
  for (const p of parts) {
    result.set(p, cursor);
    cursor += p.length;
  }
  return result;
}

export async function downloadTenantInspectionPdf(
  inspection: TenantInspectionRecord
): Promise<string> {
  const embeddedPhotos: Record<string, EmbeddedJpegImage> = {};
  let imgSeq = 1;

  for (const photo of inspection.photos) {
    const raster = await rasterizeDataUrlToJpeg(photo.dataUrl, 640, 440);
    if (raster) {
      embeddedPhotos[photo.id] = {
        name: `Im${imgSeq}`,
        ...raster,
      };
      imgSeq += 1;
    }
  }

  let embeddedSignature: EmbeddedJpegImage | null = null;
  if (inspection.signatureDataUrl) {
    const sigRaster = await rasterizeDataUrlToJpeg(inspection.signatureDataUrl, 480, 180);
    if (sigRaster) {
      embeddedSignature = {
        name: `Im${imgSeq}`,
        ...sigRaster,
      };
    }
  }

  const bytes = buildTenantInspectionPdfBytes(inspection, embeddedPhotos, embeddedSignature);
  const safeRef = inspection.reference.replace(/[^a-zA-Z0-9_-]+/g, "_");
  const safeTenant = inspection.tenantName.replace(/[^a-zA-Z0-9]+/g, "_");
  const filename = `${safeRef}_${safeTenant}_Inspection_Report.pdf`;

  const arrayBuffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([arrayBuffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
