// "Merge PDF & Photos" tool logic: combine PDFs and images (in any order)
// into a single downloadable PDF. Kept isolated from exportPdf.ts (used by
// the existing Image-to-PDF and Edit PDF tools) so this new feature cannot
// affect their behavior.
import { PDFDocument } from 'pdf-lib';
import { v4 as uuid } from 'uuid';
import { downloadFile } from './download';
import { safePdfFilename } from './validation';

export type MergeItemKind = 'pdf' | 'image';

export interface MergeItem {
  id: string;
  kind: MergeItemKind;
  name: string;
  file: File;
  /** Data URL preview — used for image thumbnails (png/jpeg/webp). */
  previewUrl?: string;
  /** Page count — only set for PDF items. */
  pageCount?: number;
}

export const PDF_MIME = 'application/pdf';
export const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
export const ACCEPTED_MERGE_TYPES = [PDF_MIME, ...IMAGE_MIMES];
/** Matches the accept attribute pattern used elsewhere in the app. */
export const ACCEPTED_MERGE_ACCEPT = 'application/pdf,image/jpeg,image/png,image/webp';

export const MAX_MERGE_FILES = 60;
export const MAX_PDF_FILE_BYTES = 40 * 1024 * 1024;
export const MAX_IMAGE_FILE_BYTES = 20 * 1024 * 1024;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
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

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode that image.'));
    img.src = src;
  });
}

function isPdfFile(file: File): boolean {
  return file.type === PDF_MIME || file.name.toLowerCase().endsWith('.pdf');
}

/**
 * Validate a dropped/selected file and turn it into a MergeItem. Throws a
 * user-readable error for unsupported formats, oversized files, or PDFs
 * that fail to parse (corrupted or password-protected).
 */
export async function createMergeItem(file: File): Promise<MergeItem> {
  if (isPdfFile(file)) {
    if (file.size > MAX_PDF_FILE_BYTES) {
      throw new Error(`"${file.name}" is larger than 40 MB.`);
    }
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const doc = await PDFDocument.load(bytes);
      const pageCount = doc.getPageCount();
      if (pageCount === 0) {
        throw new Error('empty');
      }
      return { id: uuid(), kind: 'pdf', name: file.name, file, pageCount };
    } catch {
      throw new Error(`"${file.name}" could not be opened — it may be corrupted or password-protected.`);
    }
  }

  if (IMAGE_MIMES.includes(file.type)) {
    if (file.size > MAX_IMAGE_FILE_BYTES) {
      throw new Error(`"${file.name}" is larger than 20 MB.`);
    }
    try {
      const previewUrl = await readAsDataUrl(file);
      await loadHtmlImage(previewUrl); // validates it actually decodes
      return { id: uuid(), kind: 'image', name: file.name, file, previewUrl };
    } catch {
      throw new Error(`"${file.name}" does not look like a valid image.`);
    }
  }

  throw new Error(`"${file.name}" is not a supported file — use PDF, JPG, PNG, or WEBP.`);
}

async function embedImageItem(pdfDoc: PDFDocument, item: MergeItem) {
  const type = item.file.type;

  if (type === 'image/png') {
    const bytes = new Uint8Array(await item.file.arrayBuffer());
    const embedded = await pdfDoc.embedPng(bytes);
    return { embedded, width: embedded.width, height: embedded.height };
  }
  if (type === 'image/jpeg') {
    const bytes = new Uint8Array(await item.file.arrayBuffer());
    const embedded = await pdfDoc.embedJpg(bytes);
    return { embedded, width: embedded.width, height: embedded.height };
  }

  // WEBP (or anything else pdf-lib can't embed directly): the browser can
  // still decode it into an <img>, so repaint it onto a canvas and
  // re-encode as PNG before handing it to pdf-lib. No crop/resize — the
  // canvas matches the image's natural pixel size exactly.
  const dataUrl = item.previewUrl ?? (await readAsDataUrl(item.file));
  const img = await loadHtmlImage(dataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('This browser could not create a drawing surface to convert this image.');
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const pngBytes = dataUrlToBytes(canvas.toDataURL('image/png'));
  const embedded = await pdfDoc.embedPng(pngBytes);
  return { embedded, width: embedded.width, height: embedded.height };
}

export interface MergeResult {
  mergedCount: number;
  skipped: { name: string; reason: string }[];
}

/**
 * Combine PDFs and images, in the given order, into one downloaded PDF.
 * - PDF items are copied page-for-page (via pdf-lib's copyPages) so their
 *   original content is preserved exactly, rather than being rasterized.
 * - Image items become one page each, sized to the image's own pixel
 *   dimensions, so aspect ratio is always preserved with no cropping.
 * A file that fails while merging is skipped (reported in `skipped`)
 * rather than aborting the whole merge.
 */
export async function buildMergedPdf(items: MergeItem[], filename: string): Promise<MergeResult> {
  const pdfDoc = await PDFDocument.create();
  const skipped: { name: string; reason: string }[] = [];
  let mergedCount = 0;

  for (const item of items) {
    try {
      if (item.kind === 'pdf') {
        const bytes = new Uint8Array(await item.file.arrayBuffer());
        const srcDoc = await PDFDocument.load(bytes);
        const copiedPages = await pdfDoc.copyPages(srcDoc, srcDoc.getPageIndices());
        copiedPages.forEach((page) => pdfDoc.addPage(page));
      } else {
        const { embedded, width, height } = await embedImageItem(pdfDoc, item);
        const page = pdfDoc.addPage([width, height]);
        page.drawImage(embedded, { x: 0, y: 0, width, height });
      }
      mergedCount += 1;
    } catch (err) {
      skipped.push({ name: item.name, reason: err instanceof Error ? err.message : 'could not be processed.' });
    }
  }

  if (mergedCount === 0) {
    throw new Error('None of the selected files could be merged.');
  }

  const bytes = await pdfDoc.save();
  await downloadFile(safePdfFilename(filename), new Blob([bytes.slice()], { type: 'application/pdf' }));
  return { mergedCount, skipped };
}
