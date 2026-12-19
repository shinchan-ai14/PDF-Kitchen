// Shared types for the PDF editor (add/edit text, add photos, add shapes).

export type OverlayType = 'text' | 'image' | 'shape';

export interface BaseOverlay {
  id: string;
  type: OverlayType;
  /** All geometry is in the page raster's own pixel space (EditorPage.rasterWidth/Height). */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextOverlay extends BaseOverlay {
  type: 'text';
  text: string;
  fontSize: number;
  color: string;
  fontWeight: 'normal' | 'bold';
  align: 'left' | 'center' | 'right';
}

export interface ImageOverlay extends BaseOverlay {
  type: 'image';
  src: string; // data URL
}

/** A rectangle, ellipse, triangle, or line — also used to cover/remove unwanted content. */
export type ShapeKind = 'rectangle' | 'ellipse' | 'triangle' | 'line';

export interface ShapeOverlay extends BaseOverlay {
  type: 'shape';
  shape: ShapeKind;
  color: string;
}

export type Overlay = TextOverlay | ImageOverlay | ShapeOverlay;

/**
 * A partial update that may carry fields from any overlay kind (fontSize,
 * color, shape, src, ...). Using an intersection of partials (rather than
 * `Partial<Overlay>`, whose keys would collapse to only the fields every
 * overlay kind shares) keeps these patches type-checked under `tsc -b`.
 */
export type OverlayPatch = Partial<TextOverlay> & Partial<ImageOverlay> & Partial<ShapeOverlay>;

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

export type ToolId = 'select' | 'text' | 'image' | 'shape';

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
