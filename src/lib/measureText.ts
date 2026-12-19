// Measures the exact raster-pixel bounding box for a text overlay so its
// selection box, editing textarea, and PDF export all hug the text tightly.

export const TEXT_FONT_FAMILY = 'Arial, Helvetica, sans-serif';
export const TEXT_LINE_HEIGHT = 1.3;
const MIN_BOX_WIDTH = 16;

let measureCtx: CanvasRenderingContext2D | null = null;

function getMeasureContext(): CanvasRenderingContext2D | null {
  if (measureCtx) return measureCtx;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  measureCtx = canvas.getContext('2d');
  return measureCtx;
}

/** Word-wrap a single paragraph the same way PDF export does. */
function wrapParagraph(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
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
  lines.push(current);
  return lines;
}

/** Return the tight { width, height } in raster pixels for the given text style. */
export function measureTextBox(
  text: string,
  fontSize: number,
  fontWeight: 'normal' | 'bold',
  maxWidth?: number,
): { width: number; height: number } {
  const safeFontSize = Number.isFinite(fontSize) && fontSize > 0 ? fontSize : 24;
  const lineHeight = safeFontSize * TEXT_LINE_HEIGHT;
  const paragraphs = text.split('\n');
  const ctx = getMeasureContext();
  // Small horizontal cushion so sub-pixel rounding never wraps the last glyph.
  const cushionX = Math.ceil(Math.max(4, safeFontSize * 0.12));

  if (!ctx) {
    const longest = Math.max(1, ...paragraphs.map((p) => p.length));
    const width = Math.max(MIN_BOX_WIDTH, Math.ceil(longest * safeFontSize * 0.58) + cushionX);
    const height = Math.max(Math.ceil(lineHeight), Math.ceil(paragraphs.length * lineHeight));
    return {
      width: maxWidth !== undefined ? Math.min(width, Math.max(MIN_BOX_WIDTH, maxWidth)) : width,
      height,
    };
  }

  ctx.font = `${fontWeight} ${safeFontSize}px ${TEXT_FONT_FAMILY}`;
  const rawLimit = maxWidth !== undefined ? Math.max(MIN_BOX_WIDTH, maxWidth - cushionX) : Infinity;

  let maxLineWidth = 0;
  let totalLines = 0;
  for (const paragraph of paragraphs) {
    const lines = Number.isFinite(rawLimit) ? wrapParagraph(ctx, paragraph, rawLimit) : [paragraph];
    for (const line of lines) {
      const w = ctx.measureText(line).width;
      if (w > maxLineWidth) maxLineWidth = w;
    }
    totalLines += Math.max(1, lines.length);
  }

  const minEmptyWidth = Math.max(MIN_BOX_WIDTH, Math.ceil(safeFontSize * 0.6));
  const desiredWidth = maxLineWidth > 0 ? Math.ceil(maxLineWidth) + cushionX : minEmptyWidth;
  const width =
    maxWidth !== undefined
      ? Math.min(Math.max(MIN_BOX_WIDTH, maxWidth), desiredWidth)
      : desiredWidth;
  const height = Math.max(Math.ceil(lineHeight), Math.ceil(totalLines * lineHeight));

  return { width, height };
}
