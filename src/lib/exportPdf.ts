// Turns edited pages, or a list of photos, into a downloadable PDF.
import { PDFDocument } from 'pdf-lib';
import { downloadFile } from './download';
import { safePdfFilename } from './validation';
import { buildCanvasFont, TEXT_LINE_HEIGHT } from './measureText';
import type { EditorPage, Overlay } from '../types/editor';

export type PageSizeOption = 'fit' | 'a4' | 'letter' | 'square';

const PAGE_SIZES_PT: Record<Exclude<PageSizeOption, 'fit'>, { width: number; height: number }> = {
  a4: { width: 595.28, height: 841.89 },
  letter: { width: 612, height: 792 },
  square: { width: 700, height: 700 },
};

export interface ImageItem {
  id: string;
  name: string;
  dataUrl: string;
  width: number;
  height: number;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const parts = dataUrl.split(',');
  const base64 = parts.length > 1 ? parts[1] : '';
  let binary: string;
  try {
    binary = atob(base64);
  } catch {
    throw new Error('Invalid image data — could not decode the image.');
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBlob(bytes: Uint8Array, type: string): Blob {
  return new Blob([bytes.slice()], { type });
}

async function embedRasterImage(pdfDoc: PDFDocument, dataUrl: string) {
  const bytes = dataUrlToUint8Array(dataUrl);
  if (dataUrl.startsWith('data:image/png')) {
    return pdfDoc.embedPng(bytes);
  }
  if (dataUrl.startsWith('data:image/jpeg')) {
    return pdfDoc.embedJpg(bytes);
  }
  throw new Error('Unsupported image type — only JPEG and PNG images are supported.');
}

/** Build a brand-new PDF where each photo becomes one page. */
export async function buildPdfFromImages(
  images: ImageItem[],
  pageSize: PageSizeOption,
  marginPt: number,
  filename: string,
): Promise<void> {
  const pdfDoc = await PDFDocument.create();
  for (const image of images) {
    const embedded = await embedRasterImage(pdfDoc, image.dataUrl);

    let pageWidth = image.width;
    let pageHeight = image.height;
    let drawWidth = image.width;
    let drawHeight = image.height;
    let x = 0;
    let y = 0;

    if (pageSize !== 'fit') {
      const size = PAGE_SIZES_PT[pageSize];
      pageWidth = size.width;
      pageHeight = size.height;
      const availableWidth = Math.max(1, pageWidth - marginPt * 2);
      const availableHeight = Math.max(1, pageHeight - marginPt * 2);
      const scale = Math.min(availableWidth / image.width, availableHeight / image.height);
      drawWidth = image.width * scale;
      drawHeight = image.height * scale;
      x = (pageWidth - drawWidth) / 2;
      y = (pageHeight - drawHeight) / 2;
    }

    const page = pdfDoc.addPage([pageWidth, pageHeight]);
    page.drawImage(embedded, { x, y, width: drawWidth, height: drawHeight });
  }
  const bytes = await pdfDoc.save();
  await downloadFile(safePdfFilename(filename), bytesToBlob(bytes, 'application/pdf'));
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load an image used on this page.'));
    img.src = src;
  });
}

function wrapLine(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  if (!text) return [''];
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && ctx.measureText(candidate).width > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawShape(ctx: CanvasRenderingContext2D, overlay: Extract<Overlay, { type: 'shape' }>): void {
  ctx.save();
  ctx.globalAlpha = overlay.opacity ?? 1;
  ctx.fillStyle = overlay.color;
  ctx.strokeStyle = overlay.color;
  const { x, y, width, height, strokeOnly } = overlay;
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const outlineStroke = Math.max(2, Math.min(safeW, safeH) * 0.045);

  switch (overlay.shape) {
    case 'rectangle':
      if (strokeOnly) {
        const half = outlineStroke / 2;
        ctx.lineWidth = outlineStroke;
        ctx.strokeRect(x + half, y + half, Math.max(1, safeW - outlineStroke), Math.max(1, safeH - outlineStroke));
      } else {
        ctx.fillRect(x, y, width, height);
      }
      break;
    case 'ellipse':
      ctx.beginPath();
      if (strokeOnly) {
        const half = outlineStroke / 2;
        ctx.lineWidth = outlineStroke;
        ctx.ellipse(
          x + safeW / 2,
          y + safeH / 2,
          Math.max(0.5, safeW / 2 - half),
          Math.max(0.5, safeH / 2 - half),
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      } else {
        ctx.ellipse(x + width / 2, y + height / 2, Math.max(width, 0.01) / 2, Math.max(height, 0.01) / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'triangle':
      ctx.beginPath();
      if (strokeOnly) {
        const pad = outlineStroke;
        ctx.lineWidth = outlineStroke;
        ctx.lineJoin = 'round';
        ctx.moveTo(x + safeW / 2, y + pad);
        ctx.lineTo(x + pad, y + Math.max(pad, safeH - pad / 2));
        ctx.lineTo(x + Math.max(pad, safeW - pad), y + Math.max(pad, safeH - pad / 2));
        ctx.closePath();
        ctx.stroke();
      } else {
        ctx.moveTo(x + width / 2, y);
        ctx.lineTo(x, y + height);
        ctx.lineTo(x + width, y + height);
        ctx.closePath();
        ctx.fill();
      }
      break;
    case 'line': {
      const lineWidth = Math.max(2, Math.min(safeW, safeH) * 0.06);
      const pad = Math.min(lineWidth, Math.min(safeW, safeH) / 4);
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + pad, y + pad);
      ctx.lineTo(x + Math.max(pad, safeW - pad), y + Math.max(pad, safeH - pad));
      ctx.stroke();
      break;
    }
    case 'arrow': {
      const lineWidth = Math.max(2, Math.min(safeW, safeH) * 0.06);
      const pad = Math.min(lineWidth, Math.min(safeW, safeH) / 4);
      const x1 = x + pad;
      const y1 = y + pad;
      const x2 = x + Math.max(pad, safeW - pad);
      const y2 = y + Math.max(pad, safeH - pad);
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const headLen = Math.max(10, Math.min(44, Math.hypot(x2 - x1, y2 - y1) * 0.25));
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(x2, y2);
      ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
      ctx.stroke();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

function drawStroke(ctx: CanvasRenderingContext2D, overlay: Extract<Overlay, { type: 'draw' }>): void {
  if (overlay.points.length === 0) return;
  ctx.save();
  ctx.globalAlpha = overlay.opacity ?? 1;
  ctx.strokeStyle = overlay.color;
  ctx.fillStyle = overlay.color;
  ctx.lineWidth = Math.max(1, overlay.strokeWidth);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const toX = (px: number) => overlay.x + px * overlay.width;
  const toY = (py: number) => overlay.y + py * overlay.height;

  if (overlay.points.length === 1) {
    const p = overlay.points[0];
    ctx.beginPath();
    ctx.arc(toX(p.x), toY(p.y), Math.max(0.5, overlay.strokeWidth / 2), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(toX(overlay.points[0].x), toY(overlay.points[0].y));
  for (let i = 1; i < overlay.points.length; i += 1) {
    ctx.lineTo(toX(overlay.points[i].x), toY(overlay.points[i].y));
  }
  ctx.stroke();
  ctx.restore();
}

async function drawOverlay(ctx: CanvasRenderingContext2D, overlay: Overlay): Promise<void> {
  if (overlay.type === 'shape') {
    drawShape(ctx, overlay);
    return;
  }
  if (overlay.type === 'draw') {
    drawStroke(ctx, overlay);
    return;
  }
  if (overlay.type === 'image') {
    const img = await loadImage(overlay.src);
    ctx.save();
    ctx.globalAlpha = overlay.opacity ?? 1;
    ctx.drawImage(img, overlay.x, overlay.y, overlay.width, overlay.height);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.globalAlpha = overlay.opacity ?? 1;
  if (overlay.backgroundColor) {
    ctx.fillStyle = overlay.backgroundColor;
    ctx.fillRect(overlay.x, overlay.y, overlay.width, overlay.height);
  }
  ctx.fillStyle = overlay.color;
  ctx.font = buildCanvasFont(overlay.fontSize, overlay.fontWeight, overlay.fontStyle ?? 'normal', overlay.fontFamily ?? 'sans');
  ctx.textBaseline = 'top';
  ctx.textAlign = overlay.align;
  const lineHeight = overlay.fontSize * TEXT_LINE_HEIGHT;
  const anchorX =
    overlay.align === 'left'
      ? overlay.x
      : overlay.align === 'right'
        ? overlay.x + overlay.width
        : overlay.x + overlay.width / 2;

  let lineIndex = 0;
  for (const paragraph of overlay.text.split('\n')) {
    const wrapped = wrapLine(ctx, paragraph, overlay.width);
    for (const line of wrapped) {
      const lineY = overlay.y + lineIndex * lineHeight;
      ctx.fillText(line, anchorX, lineY);
      if (overlay.underline && line.length > 0) {
        const textWidth = ctx.measureText(line).width;
        const startX =
          overlay.align === 'left'
            ? anchorX
            : overlay.align === 'right'
              ? anchorX - textWidth
              : anchorX - textWidth / 2;
        const thickness = Math.max(1, overlay.fontSize * 0.065);
        ctx.fillRect(startX, lineY + overlay.fontSize * 1.05, textWidth, thickness);
      }
      lineIndex += 1;
    }
  }
  ctx.restore();
}

async function flattenPageToDataUrl(page: EditorPage): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = page.rasterWidth;
  canvas.height = page.rasterHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create a drawing surface to export this page.');
  }
  const base = await loadImage(page.baseImage);
  ctx.drawImage(base, 0, 0, canvas.width, canvas.height);
  for (const overlay of page.overlays) {
    // Overlays must be drawn in order so later edits sit on top of earlier ones.
    // If a single overlay image fails to load, skip it rather than aborting the whole export.
    try {
      await drawOverlay(ctx, overlay);
    } catch {
      // Silently skip overlays whose image data is corrupt or missing.
    }
  }
  return canvas.toDataURL('image/png');
}

/** Flatten every edited page (original + overlays) into a brand-new PDF. */
export async function exportEditedPdf(pages: EditorPage[], filename: string): Promise<void> {
  const pdfDoc = await PDFDocument.create();
  for (const page of pages) {
    const flattened = await flattenPageToDataUrl(page);
    const embedded = await pdfDoc.embedPng(dataUrlToUint8Array(flattened));
    const pdfPage = pdfDoc.addPage([page.widthPt, page.heightPt]);
    pdfPage.drawImage(embedded, { x: 0, y: 0, width: page.widthPt, height: page.heightPt });
  }
  const bytes = await pdfDoc.save();
  await downloadFile(safePdfFilename(filename), bytesToBlob(bytes, 'application/pdf'));
}
