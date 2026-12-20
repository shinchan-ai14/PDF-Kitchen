// Shared types for the PDF editor (add/edit text, add photos, add shapes, freehand draw/highlight).

export type OverlayType = 'text' | 'image' | 'shape' | 'draw';

export type FontFamilyKey = 'sans' | 'serif' | 'mono';

export interface BaseOverlay {
  id: string;
  type: OverlayType;
  /** All geometry is in the page raster's own pixel space (EditorPage.rasterWidth/Height). */
  x: number;
  y: number;
  width: number;
  height: number;
  /** 0..1 opacity; defaults to 1 when omitted. */
  opacity?: number;
}

export interface TextOverlay extends BaseOverlay {
  type: 'text';
  text: string;
  fontSize: number;
  color: string;
  fontWeight: 'normal' | 'bold';
  fontStyle?: 'normal' | 'italic';
  underline?: boolean;
  fontFamily?: FontFamilyKey;
  backgroundColor?: string;
  align: 'left' | 'center' | 'right';
}

export interface ImageOverlay extends BaseOverlay {
  type: 'image';
  src: string; // data URL
}

/** Shapes (rectangle, ellipse, triangle, line, arrow) — also used to cover/annotate content. */
export type ShapeKind = 'rectangle' | 'ellipse' | 'triangle' | 'line' | 'arrow';

export interface ShapeOverlay extends BaseOverlay {
  type: 'shape';
  shape: ShapeKind;
  color: string;
  /** When true on closed shapes (rectangle/ellipse/triangle), draws an outline instead of a fill. */
  strokeOnly?: boolean;
}

/** Normalized point in [0..1] relative to DrawOverlay's bounding box (x, y, width, height). */
export interface NormalizedPoint {
  x: number;
  y: number;
}

export interface DrawOverlay extends BaseOverlay {
  type: 'draw';
  points: NormalizedPoint[];
  color: string;
  strokeWidth: number;
  opacity: number;
}

export type Overlay = TextOverlay | ImageOverlay | ShapeOverlay | DrawOverlay;

/**
 * A partial update that may carry fields from any overlay kind (fontSize,
 * color, shape, src, points, ...). Using an intersection of partials keeps
 * these patches type-checked under `tsc -b`.
 */
export type OverlayPatch = Partial<TextOverlay> & Partial<ImageOverlay> & Partial<ShapeOverlay> & Partial<DrawOverlay>;

export interface EditorPage {
  id: string;
  pageNumber: number; // 1-based, for display only
  widthPt: number; // PDF point size (72dpi) used when re-exporting
  heightPt: number;
  rasterWidth: number; // pixel size of baseImage
  rasterHeight: number;
  baseImage: string; // data URL (PNG) of the rendered original page
  overlays: Overlay[];
}

export type ToolId = 'select' | 'text' | 'image' | 'shape' | 'draw' | 'highlight';

export interface PagePoint {
  x: number;
  y: number;
}

export interface PageRect {
  x: number;
  y: number;
  width: number;
  height: number;
}
