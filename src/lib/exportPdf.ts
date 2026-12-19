// Turns edited pages, or a list of photos, into a downloadable PDF.
import { PDFDocument } from 'pdf-lib';
import { downloadFile } from './download';
import { safePdfFilename } from './validation';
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
  ctx.fillStyle = overlay.color;
  const { x, y, width, height } = overlay;
  switch (overlay.shape) {
    case 'rectangle':
      ctx.fillRect(x, y, width, height);
      break;
    case 'ellipse':
      ctx.beginPath();
      ctx.ellipse(x + width / 2, y + height / 2, Math.max(width, 0.01) / 2, Math.max(height, 0.01) / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'triangle':
      ctx.beginPath();
      ctx.moveTo(x + width / 2, y);
      ctx.lineTo(x, y + height);
      ctx.lineTo(x + width, y + height);
      ctx.closePath();
      ctx.fill();
      break;
    case 'line':
      ctx.strokeStyle = overlay.color;
      ctx.lineWidth = Math.max(2, Math.min(width, height) * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + width, y + height);
      ctx.stroke();
      break;
    default:
      break;
  }
  ctx.restore();
}

async function drawOverlay(ctx: CanvasRenderingContext2D, overlay: Overlay): Promise<void> {
  if (overlay.type === 'shape') {
    drawShape(ctx, overlay);
    return;
  }
  if (overlay.type === 'image') {
    const img = await loadImage(overlay.src);
    ctx.drawImage(img, overlay.x, overlay.y, overlay.width, overlay.height);
    return;
  }
  ctx.save();
  ctx.fillStyle = overlay.color;
  ctx.font = `${overlay.fontWeight} ${overlay.fontSize}px Arial, Helvetica, sans-serif`;
  ctx.textBaseline = 'top';
  ctx.textAlign = overlay.align;
  const lineHeight = overlay.fontSize * 1.3;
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
      ctx.fillText(line, anchorX, overlay.y + lineIndex * lineHeight);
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
