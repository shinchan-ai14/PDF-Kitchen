// The big editable canvas for one PDF page: background raster + draggable,
// resizable text/image/shape/drawing overlays. All overlay geometry is stored
// in the page's raster pixel space; this component converts to/from on-screen
// percentages so it stays responsive at any viewport width.
import { useEffect, useRef, useState } from 'react';
import type {
  DrawOverlay,
  EditorPage,
  NormalizedPoint,
  Overlay,
  OverlayPatch,
  PagePoint,
  PageRect,
  ShapeKind,
  ToolId,
} from '../types/editor';
import { type Handle, ResizeHandles } from './ResizeHandles';
import { ShapeVisual } from './ShapeVisual';
import { sanitizeOverlayRect } from '../lib/validation';
import { FONT_FAMILY_CSS, measureTextBox, TEXT_LINE_HEIGHT } from '../lib/measureText';

export interface NewStrokePayload {
  x: number;
  y: number;
  width: number;
  height: number;
  points: NormalizedPoint[];
  color: string;
  strokeWidth: number;
  opacity: number;
}

interface PageCanvasEditorProps {
  page: EditorPage;
  tool: ToolId;
  shapeKind: ShapeKind;
  shapeColor: string;
  shapeStrokeOnly: boolean;
  brushColor: string;
  brushSize: number;
  brushOpacity: number;
  selectedOverlayId: string | null;
  editingOverlayId: string | null;
  onSelectOverlay: (id: string | null) => void;
  onStartEditingText: (id: string) => void;
  onStopEditingText: () => void;
  onAddTextAt: (x: number, y: number) => void;
  onRequestImageAt: (x: number, y: number) => void;
  onAddShape: (rect: PageRect) => void;
  onAddStroke: (stroke: NewStrokePayload) => void;
  onUpdateOverlay: (id: string, patch: OverlayPatch, options?: { skipHistory?: boolean }) => void;
  onRecordHistory: () => void;
  onDeleteOverlay: (id: string) => void;
  onCommitTextEdit: (id: string, text: string) => void;
}

const MIN_SIZE = 16;
export const DEFAULT_TEXT_CONTENT = 'New text';
export const DEFAULT_TEXT_FONT_SIZE = 32;

const TOOL_INSTRUCTIONS: Record<ToolId, string> = {
  select: 'Select tool. Tab to an element, then use arrow keys to move it, or Delete to remove it.',
  text: 'Add text tool. Click the page, or press Enter while the page is focused, to add a text box.',
  image: 'Add photo tool. Click the page, or press Enter while the page is focused, to choose a photo.',
  shape: 'Add shape tool. Drag on the page to draw a shape, or press Enter while the page is focused to add one in the middle.',
  draw: 'Draw tool. Drag on the page to draw freehand.',
  highlight: 'Highlight tool. Drag across the page to highlight content.',
};

function describeOverlay(overlay: Overlay): string {
  if (overlay.type === 'text') return `Text box: ${overlay.text.trim() || 'empty'}`;
  if (overlay.type === 'image') return 'Photo';
  if (overlay.type === 'draw') return overlay.opacity < 0.8 ? 'Highlight stroke' : 'Drawing';
  return `${overlay.shape.charAt(0).toUpperCase()}${overlay.shape.slice(1)} shape`;
}

function safeReleaseCapture(target: Element, pointerId: number): void {
  try {
    if (target.hasPointerCapture(pointerId)) {
      target.releasePointerCapture(pointerId);
    }
  } catch {
    // Some mobile browsers auto-release capture before pointercancel fires.
  }
}

function StrokeSvg({
  points,
  width,
  height,
  color,
  strokeWidth,
  opacity,
}: {
  points: NormalizedPoint[];
  width: number;
  height: number;
  color: string;
  strokeWidth: number;
  opacity: number;
}) {
  if (points.length === 0) return null;
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);

  if (points.length === 1) {
    const p = points[0];
    return (
      <svg width="100%" height="100%" viewBox={`0 0 ${safeW} ${safeH}`} style={{ display: 'block', opacity, overflow: 'visible' }}>
        <circle cx={p.x * safeW} cy={p.y * safeH} r={Math.max(0.5, strokeWidth / 2)} fill={color} />
      </svg>
    );
  }

  const pts = points.map((p) => `${p.x * safeW},${p.y * safeH}`).join(' ');
  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${safeW} ${safeH}`} style={{ display: 'block', opacity, overflow: 'visible' }}>
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth={Math.max(1, strokeWidth)}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PageCanvasEditor({
  page,
  tool,
  shapeKind,
  shapeColor,
  shapeStrokeOnly,
  brushColor,
  brushSize,
  brushOpacity,
  selectedOverlayId,
  editingOverlayId,
  onSelectOverlay,
  onStartEditingText,
  onStopEditingText,
  onAddTextAt,
  onRequestImageAt,
  onAddShape,
  onAddStroke,
  onUpdateOverlay,
  onRecordHistory,
  onDeleteOverlay,
  onCommitTextEdit,
}: PageCanvasEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [draftRect, setDraftRect] = useState<PageRect | null>(null);
  const [draftStroke, setDraftStroke] = useState<PagePoint[] | null>(null);
  const [displayScale, setDisplayScale] = useState(1);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const update = () => setDisplayScale(el.clientWidth / page.rasterWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [page.rasterWidth]);

  function toPagePoint(clientX: number, clientY: number): PagePoint {
    const container = containerRef.current;
    if (!container) return { x: 0, y: 0 };
    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    const scaleX = page.rasterWidth / rect.width;
    const scaleY = page.rasterHeight / rect.height;
    return {
      x: Math.min(Math.max(0, (clientX - rect.left) * scaleX), page.rasterWidth),
      y: Math.min(Math.max(0, (clientY - rect.top) * scaleY), page.rasterHeight),
    };
  }

  function handleContainerClick(e: React.MouseEvent<HTMLDivElement>) {
    const clickedBackground = e.target === e.currentTarget;
    if (tool === 'select') {
      if (clickedBackground) onSelectOverlay(null);
      return;
    }
    if (!clickedBackground) return;
    const point = toPagePoint(e.clientX, e.clientY);
    if (tool === 'text') onAddTextAt(point.x, point.y);
    if (tool === 'image') onRequestImageAt(point.x, point.y);
  }

  function handleContainerKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget) return;
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (tool === 'select' || tool === 'draw' || tool === 'highlight') return;
    e.preventDefault();
    const center = { x: page.rasterWidth / 2, y: page.rasterHeight / 2 };
    if (tool === 'text') {
      const size = measureTextBox(DEFAULT_TEXT_CONTENT, DEFAULT_TEXT_FONT_SIZE, 'normal', page.rasterWidth);
      onAddTextAt(center.x - size.width / 2, center.y - size.height / 2);
    } else if (tool === 'image') {
      onRequestImageAt(center.x, center.y);
    } else if (tool === 'shape') {
      const width = Math.min(200, page.rasterWidth * 0.3);
      const height = Math.min(140, page.rasterHeight * 0.3);
      onAddShape({ x: center.x - width / 2, y: center.y - height / 2, width, height });
    }
  }

  function handleContainerPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (tool === 'draw' || tool === 'highlight') {
      const container = e.currentTarget;
      container.setPointerCapture(e.pointerId);
      const start = toPagePoint(e.clientX, e.clientY);
      const livePoints: PagePoint[] = [start];
      setDraftStroke([start]);
      const color = brushColor;
      const strokeWidth = brushSize;
      const opacity = brushOpacity;

      function onMove(ev: PointerEvent) {
        const cur = toPagePoint(ev.clientX, ev.clientY);
        const last = livePoints[livePoints.length - 1];
        // Skip near-duplicate points so strokes stay smooth and lightweight.
        if (Math.hypot(cur.x - last.x, cur.y - last.y) < 1.5) return;
        livePoints.push(cur);
        setDraftStroke([...livePoints]);
      }

      function finalize() {
        container.removeEventListener('pointermove', onMove);
        container.removeEventListener('pointerup', onUp);
        container.removeEventListener('pointercancel', onCancel);
        safeReleaseCapture(container, e.pointerId);
        setDraftStroke(null);
      }

      function onUp() {
        finalize();
        if (livePoints.length === 0) return;
        let minX = livePoints[0].x;
        let minY = livePoints[0].y;
        let maxX = livePoints[0].x;
        let maxY = livePoints[0].y;
        for (const p of livePoints) {
          if (p.x < minX) minX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.x > maxX) maxX = p.x;
          if (p.y > maxY) maxY = p.y;
        }
        // Pad bounding box by half stroke width so round caps never clip.
        const pad = strokeWidth / 2 + 2;
        const x = Math.max(0, minX - pad);
        const y = Math.max(0, minY - pad);
        const right = Math.min(page.rasterWidth, maxX + pad);
        const bottom = Math.min(page.rasterHeight, maxY + pad);
        const width = Math.max(MIN_SIZE, right - x);
        const height = Math.max(MIN_SIZE, bottom - y);
        const normalized: NormalizedPoint[] = livePoints.map((p) => ({
          x: (p.x - x) / width,
          y: (p.y - y) / height,
        }));
        onAddStroke({ x, y, width, height, points: normalized, color, strokeWidth, opacity });
      }

      function onCancel() {
        finalize();
      }

      container.addEventListener('pointermove', onMove);
      container.addEventListener('pointerup', onUp);
      container.addEventListener('pointercancel', onCancel);
      return;
    }

    if (tool !== 'shape') return;
    const container = e.currentTarget;
    container.setPointerCapture(e.pointerId);
    const start = toPagePoint(e.clientX, e.clientY);
    const initialRect: PageRect = { x: start.x, y: start.y, width: 0, height: 0 };
    const liveRectRef = { current: initialRect as PageRect | null };
    setDraftRect(initialRect);

    function onMove(ev: PointerEvent) {
      const cur = toPagePoint(ev.clientX, ev.clientY);
      const next: PageRect = {
        x: Math.min(start.x, cur.x),
        y: Math.min(start.y, cur.y),
        width: Math.abs(cur.x - start.x),
        height: Math.abs(cur.y - start.y),
      };
      liveRectRef.current = next;
      setDraftRect(next);
    }
    function onUp() {
      container.removeEventListener('pointermove', onMove);
      container.removeEventListener('pointerup', onUp);
      container.removeEventListener('pointercancel', onCancel);
      safeReleaseCapture(container, e.pointerId);
      const finalRect = liveRectRef.current;
      liveRectRef.current = null;
      setDraftRect(null);
      if (finalRect && finalRect.width > 4 && finalRect.height > 4) onAddShape(finalRect);
    }
    function onCancel() {
      container.removeEventListener('pointermove', onMove);
      container.removeEventListener('pointerup', onUp);
      container.removeEventListener('pointercancel', onCancel);
      safeReleaseCapture(container, e.pointerId);
      liveRectRef.current = null;
      setDraftRect(null);
    }
    container.addEventListener('pointermove', onMove);
    container.addEventListener('pointerup', onUp);
    container.addEventListener('pointercancel', onCancel);
  }

  function handleOverlayPointerDown(e: React.PointerEvent<HTMLDivElement>, overlay: Overlay) {
    if (tool !== 'select') return;
    e.stopPropagation();
    onSelectOverlay(overlay.id);
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startX = overlay.x;
    const startY = overlay.y;
    let moved = false;
    let historyRecorded = false;

    function getScale() {
      const container = containerRef.current;
      if (!container) return null;
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      return {
        scaleX: page.rasterWidth / rect.width,
        scaleY: page.rasterHeight / rect.height,
      };
    }

    function onMove(ev: PointerEvent) {
      const scale = getScale();
      if (!scale) return;
      const dx = (ev.clientX - startClientX) * scale.scaleX;
      const dy = (ev.clientY - startClientY) * scale.scaleY;
      // Ignore tiny accidental jitter on touch taps so tapping text opens the editor cleanly.
      if (!moved && Math.hypot(dx, dy) < 2) return;
      if (!historyRecorded) {
        onRecordHistory();
        historyRecorded = true;
      }
      moved = true;
      const clamped = sanitizeOverlayRect(
        startX + dx,
        startY + dy,
        overlay.width,
        overlay.height,
        page.rasterWidth,
        page.rasterHeight,
      );
      onUpdateOverlay(overlay.id, { x: clamped.x, y: clamped.y }, { skipHistory: true });
    }
    function onUp() {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onCancel);
      safeReleaseCapture(target, e.pointerId);
      if (!moved && overlay.type === 'text') {
        onStartEditingText(overlay.id);
      }
    }
    function onCancel() {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onCancel);
      safeReleaseCapture(target, e.pointerId);
    }
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
    target.addEventListener('pointercancel', onCancel);
  }

  function handleOverlayKeyDown(e: React.KeyboardEvent<HTMLDivElement>, overlay: Overlay) {
    if (editingOverlayId === overlay.id || e.target !== e.currentTarget) return;
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      onDeleteOverlay(overlay.id);
      return;
    }
    if (e.key === 'Enter' && overlay.type === 'text') {
      e.preventDefault();
      onStartEditingText(overlay.id);
      return;
    }
    const step = e.shiftKey ? 10 : 2;
    let dx = 0;
    let dy = 0;
    if (e.key === 'ArrowLeft') dx = -step;
    else if (e.key === 'ArrowRight') dx = step;
    else if (e.key === 'ArrowUp') dy = -step;
    else if (e.key === 'ArrowDown') dy = step;
    else return;
    e.preventDefault();
    const clamped = sanitizeOverlayRect(overlay.x + dx, overlay.y + dy, overlay.width, overlay.height, page.rasterWidth, page.rasterHeight);
    onUpdateOverlay(overlay.id, { x: clamped.x, y: clamped.y });
  }

  function handleResizePointerDown(e: React.PointerEvent<HTMLDivElement>, overlay: Overlay, handle: Handle) {
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const start = { x: overlay.x, y: overlay.y, width: overlay.width, height: overlay.height };
    const startFontSize = overlay.type === 'text' ? overlay.fontSize : null;
    const startStrokeWidth = overlay.type === 'draw' ? overlay.strokeWidth : null;
    let historyRecorded = false;

    function getScale() {
      const container = containerRef.current;
      if (!container) return null;
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      return {
        scaleX: page.rasterWidth / rect.width,
        scaleY: page.rasterHeight / rect.height,
      };
    }

    function onMove(ev: PointerEvent) {
      const scale = getScale();
      if (!scale) return;
      if (!historyRecorded) {
        onRecordHistory();
        historyRecorded = true;
      }
      const dx = (ev.clientX - startClientX) * scale.scaleX;
      const dy = (ev.clientY - startClientY) * scale.scaleY;

      let newWidth = start.width;
      let newHeight = start.height;
      if (handle === 'se') {
        newWidth = Math.max(MIN_SIZE, start.width + dx);
        newHeight = Math.max(MIN_SIZE, start.height + dy);
      } else if (handle === 'sw') {
        newWidth = Math.max(MIN_SIZE, start.width - dx);
        newHeight = Math.max(MIN_SIZE, start.height + dy);
      } else if (handle === 'ne') {
        newWidth = Math.max(MIN_SIZE, start.width + dx);
        newHeight = Math.max(MIN_SIZE, start.height - dy);
      } else {
        newWidth = Math.max(MIN_SIZE, start.width - dx);
        newHeight = Math.max(MIN_SIZE, start.height - dy);
      }

      if (overlay.type === 'image' && start.height > 0 && start.width > 0) {
        const aspect = start.width / start.height;
        const growth = Math.max(newWidth / start.width, newHeight / start.height);
        newWidth = Math.max(MIN_SIZE, start.width * growth);
        newHeight = Math.max(MIN_SIZE, newWidth / aspect);
      }

      let newX = start.x;
      let newY = start.y;
      if (handle === 'sw') {
        newX = start.x + start.width - newWidth;
      } else if (handle === 'ne') {
        newY = start.y + start.height - newHeight;
      } else if (handle === 'nw') {
        newX = start.x + start.width - newWidth;
        newY = start.y + start.height - newHeight;
      }

      const clamped = sanitizeOverlayRect(newX, newY, newWidth, newHeight, page.rasterWidth, page.rasterHeight);

      if (overlay.type === 'text' && startFontSize !== null && start.height > 0) {
        const fontScale = clamped.height / start.height;
        const candidate = startFontSize * fontScale;
        const nextFontSize = Number.isFinite(candidate) && candidate > 0 ? candidate : startFontSize;
        onUpdateOverlay(overlay.id, { ...clamped, fontSize: nextFontSize }, { skipHistory: true });
        return;
      }
      if (overlay.type === 'draw' && startStrokeWidth !== null && start.width > 0 && start.height > 0) {
        const strokeScale = (clamped.width / start.width + clamped.height / start.height) / 2;
        onUpdateOverlay(overlay.id, { ...clamped, strokeWidth: Math.max(1, startStrokeWidth * strokeScale) }, { skipHistory: true });
        return;
      }
      onUpdateOverlay(overlay.id, clamped, { skipHistory: true });
    }
    function onUp() {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onCancel);
      safeReleaseCapture(target, e.pointerId);
    }
    function onCancel() {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onCancel);
      safeReleaseCapture(target, e.pointerId);
    }
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
    target.addEventListener('pointercancel', onCancel);
  }

  const isDrawingTool = tool === 'draw' || tool === 'highlight';
  const cursor =
    tool === 'select'
      ? 'default'
      : tool === 'shape' || isDrawingTool
        ? 'crosshair'
        : 'copy';

  return (
    <div
      ref={containerRef}
      onClick={handleContainerClick}
      onPointerDown={handleContainerPointerDown}
      onKeyDown={handleContainerKeyDown}
      tabIndex={0}
      role="group"
      aria-label={`Page ${page.pageNumber} editing canvas. ${TOOL_INSTRUCTIONS[tool]}`}
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: `${page.rasterWidth} / ${page.rasterHeight}`,
        backgroundColor: '#fff',
        borderRadius: 4,
        boxShadow: 'var(--pk-shadow-lg)',
        overflow: 'hidden',
        cursor,
        userSelect: 'none',
        touchAction: tool === 'shape' || isDrawingTool ? 'none' : undefined,
      }}
    >
      <img src={page.baseImage} alt={`Page ${page.pageNumber}`} draggable={false} style={{ width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }} />

      {page.overlays.map((overlay) => {
        const isSelected = overlay.id === selectedOverlayId;
        const selectableClass = tool === 'select' && !isSelected ? 'pk-overlay-selectable' : undefined;
        const positionStyle: React.CSSProperties = {
          position: 'absolute',
          left: `${(overlay.x / page.rasterWidth) * 100}%`,
          top: `${(overlay.y / page.rasterHeight) * 100}%`,
          width: `${(overlay.width / page.rasterWidth) * 100}%`,
          height: `${(overlay.height / page.rasterHeight) * 100}%`,
          outline: isSelected ? '1.5px solid var(--pk-primary)' : tool === 'select' ? '1px dashed transparent' : 'none',
          cursor: tool === 'select' ? 'move' : undefined,
          pointerEvents: isDrawingTool ? 'none' : undefined,
          touchAction: tool === 'select' && editingOverlayId !== overlay.id ? 'none' : undefined,
        };
        const overlayA11yProps = {
          tabIndex: isDrawingTool ? -1 : 0,
          role: 'group' as const,
          className: selectableClass,
          'aria-label': `${describeOverlay(overlay)}${isSelected ? ' (selected)' : ''}. Use arrow keys to move, Delete to remove.`,
          onFocus: () => onSelectOverlay(overlay.id),
          onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => handleOverlayKeyDown(e, overlay),
        };

        if (overlay.type === 'shape') {
          return (
            <div
              key={overlay.id}
              {...overlayA11yProps}
              onPointerDown={(e) => handleOverlayPointerDown(e, overlay)}
              onClick={(e) => {
                if (tool === 'select') e.stopPropagation();
              }}
              style={positionStyle}
            >
              <ShapeVisual
                shape={overlay.shape}
                color={overlay.color}
                opacity={overlay.opacity ?? 1}
                strokeOnly={overlay.strokeOnly}
                width={overlay.width}
                height={overlay.height}
              />
              {isSelected && <ResizeHandles overlay={overlay} onResizeStart={handleResizePointerDown} onDelete={onDeleteOverlay} />}
            </div>
          );
        }

        if (overlay.type === 'draw') {
          const d: DrawOverlay = overlay;
          return (
            <div
              key={d.id}
              {...overlayA11yProps}
              onPointerDown={(e) => handleOverlayPointerDown(e, d)}
              onClick={(e) => {
                if (tool === 'select') e.stopPropagation();
              }}
              style={positionStyle}
            >
              <StrokeSvg
                points={d.points}
                width={d.width}
                height={d.height}
                color={d.color}
                strokeWidth={d.strokeWidth}
                opacity={d.opacity}
              />
              {isSelected && <ResizeHandles overlay={d} onResizeStart={handleResizePointerDown} onDelete={onDeleteOverlay} />}
            </div>
          );
        }

        if (overlay.type === 'image') {
          return (
            <div
              key={overlay.id}
              {...overlayA11yProps}
              onPointerDown={(e) => handleOverlayPointerDown(e, overlay)}
              onClick={(e) => {
                if (tool === 'select') e.stopPropagation();
              }}
              style={positionStyle}
            >
              <img
                src={overlay.src}
                alt=""
                draggable={false}
                style={{ width: '100%', height: '100%', objectFit: 'fill', pointerEvents: 'none', opacity: overlay.opacity ?? 1 }}
              />
              {isSelected && <ResizeHandles overlay={overlay} onResizeStart={handleResizePointerDown} onDelete={onDeleteOverlay} />}
            </div>
          );
        }

        const fontFamily = FONT_FAMILY_CSS[overlay.fontFamily ?? 'sans'];
        const fontStyle = overlay.fontStyle ?? 'normal';
        const textDecoration = overlay.underline ? 'underline' : 'none';
        const textOpacity = overlay.opacity ?? 1;

        return (
          <div
            key={overlay.id}
            {...overlayA11yProps}
            onPointerDown={(e) => handleOverlayPointerDown(e, overlay)}
            onClick={(e) => {
              if (tool === 'select') e.stopPropagation();
            }}
            style={{ ...positionStyle, display: 'flex' }}
          >
            {editingOverlayId === overlay.id ? (
              <textarea
                autoFocus
                className="pk-canvas-textarea"
                aria-label="Edit text"
                defaultValue={overlay.text}
                onChange={(e) => {
                  const maxWidth = Math.max(MIN_SIZE, page.rasterWidth - overlay.x);
                  const size = measureTextBox(e.target.value, overlay.fontSize, overlay.fontWeight, maxWidth, {
                    fontStyle: overlay.fontStyle,
                    fontFamily: overlay.fontFamily,
                  });
                  onUpdateOverlay(overlay.id, { width: size.width, height: size.height }, { skipHistory: true });
                }}
                onBlur={(e) => {
                  onCommitTextEdit(overlay.id, e.target.value);
                  onStopEditingText();
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  outline: '1.5px solid var(--pk-primary)',
                  resize: 'none',
                  overflow: 'hidden',
                  background: overlay.backgroundColor || 'rgba(255,255,255,0.9)',
                  color: overlay.color,
                  opacity: textOpacity,
                  fontWeight: overlay.fontWeight,
                  fontStyle,
                  textDecoration,
                  fontSize: overlay.fontSize * displayScale,
                  textAlign: overlay.align,
                  fontFamily,
                  lineHeight: TEXT_LINE_HEIGHT,
                  padding: 0,
                  cursor: 'text',
                }}
              />
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  backgroundColor: overlay.backgroundColor || 'transparent',
                  color: overlay.color,
                  opacity: textOpacity,
                  fontWeight: overlay.fontWeight,
                  fontStyle,
                  textDecoration,
                  fontSize: overlay.fontSize * displayScale,
                  textAlign: overlay.align,
                  fontFamily,
                  whiteSpace: 'pre-wrap',
                  overflow: 'hidden',
                  lineHeight: TEXT_LINE_HEIGHT,
                }}
              >
                {overlay.text}
              </div>
            )}
            {isSelected && editingOverlayId !== overlay.id && <ResizeHandles overlay={overlay} onResizeStart={handleResizePointerDown} onDelete={onDeleteOverlay} />}
          </div>
        );
      })}

      {draftRect && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: `${(draftRect.x / page.rasterWidth) * 100}%`,
            top: `${(draftRect.y / page.rasterHeight) * 100}%`,
            width: `${(draftRect.width / page.rasterWidth) * 100}%`,
            height: `${(draftRect.height / page.rasterHeight) * 100}%`,
            border: '1.5px dashed var(--pk-primary)',
            pointerEvents: 'none',
          }}
        >
          <ShapeVisual
            shape={shapeKind}
            color={shapeColor}
            opacity={0.75}
            strokeOnly={shapeStrokeOnly}
            width={draftRect.width}
            height={draftRect.height}
          />
        </div>
      )}

      {draftStroke && draftStroke.length > 0 && (
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${page.rasterWidth} ${page.rasterHeight}`}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            opacity: brushOpacity,
          }}
        >
          {draftStroke.length === 1 ? (
            <circle cx={draftStroke[0].x} cy={draftStroke[0].y} r={Math.max(0.5, brushSize / 2)} fill={brushColor} />
          ) : (
            <polyline
              points={draftStroke.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke={brushColor}
              strokeWidth={Math.max(1, brushSize)}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
      )}
    </div>
  );
}
