// PDF.js setup + page-to-raster rendering. The worker is loaded through
// Vite's native `?worker&inline` import so no separate worker file is needed.
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import PdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?worker&inline';
import { v4 as uuid } from 'uuid';
import type { EditorPage } from '../types/editor';

let workerInitialized = false;
function ensureWorker(): void {
  if (!workerInitialized) {
    GlobalWorkerOptions.workerPort = new PdfWorker();
    workerInitialized = true;
  }
}

// Raster resolution multiplier over 72dpi PDF points. Higher = crisper text
// but more memory; 2x is a good balance for on-screen editing + export.
const RENDER_SCALE = 2;

export const MAX_PDF_PAGES = 60;
export const MAX_PDF_SIZE_BYTES = 40 * 1024 * 1024;
// Maximum raster dimension (pixels) per canvas side. Prevents memory
// exhaustion from extremely large PDF pages.
export const MAX_RASTER_DIMENSION = 4096;

export class PdfLoadError extends Error {}

export async function loadPdfAsPages(file: Blob): Promise<EditorPage[]> {
  if (file.size > MAX_PDF_SIZE_BYTES) {
    throw new PdfLoadError('This PDF is larger than 40 MB. Try a smaller file.');
  }
  ensureWorker();
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = getDocument({ data });
  const pdf = await loadingTask.promise;
  try {
    if (pdf.numPages > MAX_PDF_PAGES) {
      throw new PdfLoadError(
        `This PDF has ${pdf.numPages} pages. PDF Kitchen can edit PDFs with up to ${MAX_PDF_PAGES} pages.`,
      );
    }
    const pages: EditorPage[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const baseViewport = page.getViewport({ scale: 1 });
      const renderViewport = page.getViewport({ scale: RENDER_SCALE });
      const canvas = document.createElement('canvas');
      let renderWidth = Math.max(1, Math.ceil(renderViewport.width));
      let renderHeight = Math.max(1, Math.ceil(renderViewport.height));
      if (renderWidth > MAX_RASTER_DIMENSION || renderHeight > MAX_RASTER_DIMENSION) {
        const scale = Math.min(MAX_RASTER_DIMENSION / renderWidth, MAX_RASTER_DIMENSION / renderHeight);
        renderWidth = Math.floor(renderWidth * scale);
        renderHeight = Math.floor(renderHeight * scale);
      }
      canvas.width = renderWidth;
      canvas.height = renderHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new PdfLoadError('This browser could not create a drawing surface for this PDF.');
      }
      await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;
      pages.push({
        id: uuid(),
        pageNumber,
        widthPt: baseViewport.width,
        heightPt: baseViewport.height,
        rasterWidth: canvas.width,
        rasterHeight: canvas.height,
        baseImage: canvas.toDataURL('image/png'),
        overlays: [],
      });
      page.cleanup();
    }
    return pages;
  } finally {
    await pdf.destroy();
  }
}
