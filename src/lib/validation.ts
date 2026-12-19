// Input validation helpers used across PDF Kitchen.
// Keeps user-controlled values out of dangerous ranges before they reach
// the canvas, the PDF exporter, or the download attribute.

/** Characters that are unsafe in a download filename (path traversal, etc.). */
const UNSAFE_FILENAME_CHARS = /[\\/?*:|"<>.\0-\x1F]/g;

/** Sanitize a user-provided filename for use in a download attribute. */
export function sanitizeFilename(filename: string, fallback = 'document'): string {
  const trimmed = (filename || '').trim();
  if (!trimmed) return fallback;
  // Replace unsafe characters and collapse repeated dots/spaces.
  const safe = trimmed.replace(UNSAFE_FILENAME_CHARS, '_').replace(/_{2,}/g, '_').replace(/^_+|_+$/g, '');
  return safe || fallback;
}

/** Ensure a filename ends with .pdf and is safe to download. */
export function safePdfFilename(filename: string): string {
  const safe = sanitizeFilename(filename, 'document');
  return safe.toLowerCase().endsWith('.pdf') ? safe : `${safe}.pdf`;
}

/** Clamp a finite number into [min, max]; return fallback if not finite. */
export function clampFinite(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(Math.max(value, min), max);
}

/** Validate and clamp overlay geometry values to safe ranges. */
export function sanitizeOverlayRect(
  x: number,
  y: number,
  width: number,
  height: number,
  maxWidth: number,
  maxHeight: number,
): { x: number; y: number; width: number; height: number } {
  const MAX_COORD = 100000;
  const MIN_SIZE = 1;
  const clampedX = clampFinite(x, -MAX_COORD, MAX_COORD, 0);
  const clampedY = clampFinite(y, -MAX_COORD, MAX_COORD, 0);
  const clampedW = clampFinite(width, MIN_SIZE, maxWidth, MIN_SIZE);
  const clampedH = clampFinite(height, MIN_SIZE, maxHeight, MIN_SIZE);
  return { x: clampedX, y: clampedY, width: clampedW, height: clampedH };
}
