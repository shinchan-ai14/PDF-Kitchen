// The big editable canvas for one PDF page: background raster + draggable,
// resizable text/image/shape overlays. All overlay geometry is stored in
// the page's raster pixel space; this component converts to/from on-screen
// percentages so it stays responsive at any viewport width.
import { useEffect, useRef, useState } from 'react';
import type { EditorPage, Overlay, OverlayPatch, PageRect, ShapeKind, ToolId } from '../types/editor';
import { type Handle, ResizeHandles } from './ResizeHandles';
import { ShapeVisual } from './ShapeVisual';
import { sanitizeOverlayRect } from '../lib/validation';
import { measureTextBox, TEXT_FONT_FAMILY, TEXT_LINE_HEIGHT } from '../lib/measureText';

interface PageCanvasEditorProps {
  page: EditorPage;
  tool: ToolId;
  shapeKind: ShapeKind;
  shapeColor: string;
  selectedOverlayId: string | null;
  editingOverlayId: string | null;
  onSelectOverlay: (id: string | null) => void;
  onStartEditingText: (id: string) => void;
  onStopEditingText: () => void;
  onAddTextAt: (x: number, y: number) => void;
  onRequestImageAt: (x: number, y: number) => void;
  onAddShape: (rect: PageRect) => void;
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
};

function describeOverlay(overlay: Overlay): string {
  if (overlay.type === 'text') return `Text box: ${overlay.text.trim() || 'empty'}`;
  if (overlay.type === 'image') return 'Photo';
  return `${overlay.shape.charAt(0).toUpperCase()}${overlay.shape.slice(1)} shape`;
}

export function PageCanvasEditor({
  page,
  tool,
  shapeKind,
  shapeColor,
  selectedOverlayId,
  editingOverlayId,
  onSelectOverlay,
  onStartEditingText,
  onStopEditingText,
  onAddTextAt,
  onRequestImageAt,
  onAddShape,
  onUpdateOverlay,
  onRecordHistory,
  onDeleteOverlay,
  onCommitTextEdit,
}: PageCanvasEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [draftRect, setDraftRect] = useState<PageRect | null>(null);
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

  function toPagePoint(clientX: number, clientY: number) {
    const container = containerRef.current;
    if (!container) return { x: 0, y: 0 };
    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    const scaleX = page.rasterWidth / rect.width;
    const scaleY = page.rasterHeight / rect.height;
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  }

  function handleContainerClick(e: React.MouseEvent<HTMLDivElement>) {
    // Only react when the background itself was clicked, never when the click
    // bubbled up from an overlay — so an overlay only deselects when the user
    // actually clicks elsewhere, not as a side effect of selecting it.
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
    // Only react to keys landing on the canvas background itself — an
    // overlay that has focus handles its own keyboard shortcuts below, and
    // this must not double-handle those as they bubble up.
    if (e.target !== e.currentTarget) return;
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (tool === 'select') return;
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
    if (tool !== 'shape') return;
    const container = e.currentTarget;
    container.setPointerCapture(e.pointerId);
    const start = toPagePoint(e.clientX, e.clientY);
    const initialRect: PageRect = { x: start.x, y: start.y, width: 0, height: 0 };
    // Track the in-progress rectangle in a ref, not just in state: calling
    // onAddShape from inside a setState updater runs it twice under React 18
    // Strict Mode (which double-invokes updater functions in development),
    // silently creating two shapes per drag. Reading the ref in onUp keeps
    // the "add the shape" side effect completely separate from state.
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
      container.releasePointerCapture(e.pointerId);
      const finalRect = liveRectRef.current;
      liveRectRef.current = null;
      setDraftRect(null);
      if (finalRect && finalRect.width > 4 && finalRect.height > 4) onAddShape(finalRect);
    }
    function onCancel() {
      container.removeEventListener('pointermove', onMove);
      container.removeEventListener('pointerup', onUp);
      container.removeEventListener('pointercancel', onCancel);
      container.releasePointerCapture(e.pointerId);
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
      if (!historyRecorded) {
        onRecordHistory();
        historyRecorded = true;
      }
      moved = true;
      const dx = (ev.clientX - startClientX) * scale.scaleX;
      const dy = (ev.clientY - startClientY) * scale.scaleY;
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
      target.releasePointerCapture(e.pointerId);
      if (!moved && overlay.type === 'text') {
        // A plain click (no drag) on a text box starts editing it.
        onStartEditingText(overlay.id);
      }
    }
    function onCancel() {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onCancel);
      target.releasePointerCapture(e.pointerId);
    }
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
    target.addEventListener('pointercancel', onCancel);
  }

  function handleOverlayKeyDown(e: React.KeyboardEvent<HTMLDivElement>, overlay: Overlay) {
    // Ignore keys coming from inside an active text editor (or any child element)
    // so Backspace, Delete, Enter, and arrow keys edit text instead of deleting
    // or moving the overlay.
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

      // Photos keep their original aspect ratio while resizing so they never
      // come out stretched or squashed — the dominant drag axis wins.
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

      // Text visibly grows/shrinks with its box, with no artificial min/max font cap.
      if (overlay.type === 'text' && startFontSize !== null && start.height > 0) {
        const fontScale = clamped.height / start.height;
        const candidate = startFontSize * fontScale;
        const nextFontSize = Number.isFinite(candidate) && candidate > 0 ? candidate : startFontSize;
        onUpdateOverlay(overlay.id, { ...clamped, fontSize: nextFontSize }, { skipHistory: true });
        return;
      }
      onUpdateOverlay(overlay.id, clamped, { skipHistory: true });
    }
    function onUp() {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onCancel);
      target.releasePointerCapture(e.pointerId);
    }
    function onCancel() {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onCancel);
      target.releasePointerCapture(e.pointerId);
    }
    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onUp);
    target.addEventListener('pointercancel', onCancel);
  }

  const cursor = tool === 'select' ? 'default' : tool === 'shape' ? 'crosshair' : 'copy';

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
        touchAction: tool === 'shape' ? 'none' : undefined,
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
          touchAction: tool === 'select' && editingOverlayId !== overlay.id ? 'none' : undefined,
        };
        const overlayA11yProps = {
          tabIndex: 0,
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
              <ShapeVisual shape={overlay.shape} color={overlay.color} />
              {isSelected && <ResizeHandles overlay={overlay} onResizeStart={handleResizePointerDown} onDelete={onDeleteOverlay} />}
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
              <img src={overlay.src} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'fill', pointerEvents: 'none' }} />
              {isSelected && <ResizeHandles overlay={overlay} onResizeStart={handleResizePointerDown} onDelete={onDeleteOverlay} />}
            </div>
          );
        }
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
                  const size = measureTextBox(e.target.value, overlay.fontSize, overlay.fontWeight, maxWidth);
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
                  background: 'rgba(255,255,255,0.9)',
                  color: overlay.color,
                  fontWeight: overlay.fontWeight,
                  fontSize: overlay.fontSize * displayScale,
                  textAlign: overlay.align,
                  fontFamily: TEXT_FONT_FAMILY,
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
                  color: overlay.color,
                  fontWeight: overlay.fontWeight,
                  fontSize: overlay.fontSize * displayScale,
                  textAlign: overlay.align,
                  fontFamily: TEXT_FONT_FAMILY,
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
          }}
        >
          <ShapeVisual shape={shapeKind} color={shapeColor} opacity={0.75} />
        </div>
      )}
    </div>
  );
}
