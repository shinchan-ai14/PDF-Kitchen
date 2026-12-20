// Tool switcher + contextual properties for the selected tool/overlay.
import { useEffect, useRef, useState } from 'react';
import type {
  DrawOverlay,
  FontFamilyKey,
  ImageOverlay,
  Overlay,
  OverlayPatch,
  ShapeKind,
  ShapeOverlay,
  TextOverlay,
  ToolId,
} from '../types/editor';
import {
  ClearIcon,
  DrawIcon,
  DuplicateIcon,
  DuplicatePageIcon,
  HighlighterIcon,
  ImageToolIcon,
  InsertPageIcon,
  LayerBackIcon,
  LayerFrontIcon,
  RedoIcon,
  RotateRightIcon,
  SelectIcon,
  ShapesIcon,
  TextToolIcon,
  TrashIcon,
  UndoIcon,
} from './icons';
import { ColorSwatchRow } from './ColorSwatchRow';
import { ShapeKindPicker } from './ShapeKindPicker';

interface EditorToolbarProps {
  tool: ToolId;
  onToolChange: (tool: ToolId) => void;
  shapeKind: ShapeKind;
  onShapeKindChange: (shape: ShapeKind) => void;
  shapeColor: string;
  onShapeColorChange: (color: string) => void;
  shapeStrokeOnly: boolean;
  onShapeStrokeOnlyChange: (strokeOnly: boolean) => void;
  penColor: string;
  onPenColorChange: (color: string) => void;
  penSize: number;
  onPenSizeChange: (size: number) => void;
  highlightColor: string;
  onHighlightColorChange: (color: string) => void;
  highlightSize: number;
  onHighlightSizeChange: (size: number) => void;
  selectedOverlay: Overlay | null;
  onUpdateSelected: (patch: OverlayPatch, options?: { skipHistory?: boolean }) => void;
  onDuplicateSelected: () => void;
  onRotateSelectedImage: () => void;
  onDeleteSelected: () => void;
  onBringToFront: () => void;
  onSendToBack: () => void;
  onInsertPage: () => void;
  onDuplicatePage: () => void;
  hasPageEdits: boolean;
  onClearPageEdits: () => void;
  canUndo: boolean;
  onUndo: () => void;
  canRedo: boolean;
  onRedo: () => void;
}

const DIVIDER_STYLE: React.CSSProperties = {
  width: 1,
  alignSelf: 'stretch',
  backgroundColor: 'var(--pk-divider)',
  margin: '3px 0',
  flexShrink: 0,
};

const PEN_SIZES = [3, 6, 12, 20];
const HIGHLIGHT_SIZES = [18, 28, 40];

function isClosedShape(shape: ShapeKind): boolean {
  return shape === 'rectangle' || shape === 'ellipse' || shape === 'triangle';
}

const toolButtonStyle = (active: boolean): React.CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '7px 11px',
  borderRadius: 8,
  border: active ? '1px solid var(--pk-primary)' : '1px solid transparent',
  backgroundColor: active ? 'var(--pk-primary-soft)' : 'transparent',
  color: active ? 'var(--pk-primary-text)' : 'var(--pk-text-secondary)',
  fontSize: 12.5,
  fontWeight: 600,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  boxShadow: active ? '0 2px 8px var(--pk-accent-ring)' : 'none',
});

export function EditorToolbar({
  tool,
  onToolChange,
  shapeKind,
  onShapeKindChange,
  shapeColor,
  onShapeColorChange,
  shapeStrokeOnly,
  onShapeStrokeOnlyChange,
  penColor,
  onPenColorChange,
  penSize,
  onPenSizeChange,
  highlightColor,
  onHighlightColorChange,
  highlightSize,
  onHighlightSizeChange,
  selectedOverlay,
  onUpdateSelected,
  onDuplicateSelected,
  onRotateSelectedImage,
  onDeleteSelected,
  onBringToFront,
  onSendToBack,
  onInsertPage,
  onDuplicatePage,
  hasPageEdits,
  onClearPageEdits,
  canUndo,
  onUndo,
  canRedo,
  onRedo,
}: EditorToolbarProps) {
  return (
    <div className="pk-toolbar">
      <div
        className="pk-toolbar-group"
        role="group"
        aria-label="Editing tools"
        style={{
          gap: 3,
          padding: 3,
          borderRadius: 10,
          backgroundColor: 'var(--pk-tab-track)',
        }}
      >
        <button type="button" className="pk-btn" aria-pressed={tool === 'select'} style={toolButtonStyle(tool === 'select')} onClick={() => onToolChange('select')}>
          <SelectIcon size={15} /> Select
        </button>
        <button type="button" className="pk-btn" aria-pressed={tool === 'text'} style={toolButtonStyle(tool === 'text')} onClick={() => onToolChange('text')}>
          <TextToolIcon size={15} /> Text
        </button>
        <button type="button" className="pk-btn" aria-pressed={tool === 'image'} style={toolButtonStyle(tool === 'image')} onClick={() => onToolChange('image')}>
          <ImageToolIcon size={15} /> Photo
        </button>
        <button type="button" className="pk-btn" aria-pressed={tool === 'shape'} style={toolButtonStyle(tool === 'shape')} onClick={() => onToolChange('shape')}>
          <ShapesIcon size={15} /> Shape
        </button>
        <button type="button" className="pk-btn" aria-pressed={tool === 'draw'} style={toolButtonStyle(tool === 'draw')} onClick={() => onToolChange('draw')}>
          <DrawIcon size={15} /> Draw
        </button>
        <button type="button" className="pk-btn" aria-pressed={tool === 'highlight'} style={toolButtonStyle(tool === 'highlight')} onClick={() => onToolChange('highlight')}>
          <HighlighterIcon size={15} /> Highlight
        </button>
      </div>

      <div aria-hidden="true" style={DIVIDER_STYLE} />

      <div className="pk-toolbar-group" role="group" aria-label="History and pages">
        <button
          type="button"
          className="pk-btn"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo last action"
          style={{ ...flatIconButtonStyle, opacity: canUndo ? 1 : 0.42, cursor: canUndo ? 'pointer' : 'default' }}
        >
          <UndoIcon size={15} /> Undo
        </button>
        <button
          type="button"
          className="pk-btn"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          aria-label="Redo last undone action"
          style={{ ...flatIconButtonStyle, opacity: canRedo ? 1 : 0.42, cursor: canRedo ? 'pointer' : 'default' }}
        >
          <RedoIcon size={15} /> Redo
        </button>
        <button type="button" className="pk-btn" onClick={onInsertPage} title="Insert blank page" style={flatIconButtonStyle}>
          <InsertPageIcon size={15} /> New page
        </button>
        <button type="button" className="pk-btn" onClick={onDuplicatePage} title="Duplicate current page" aria-label="Duplicate current page" style={flatIconButtonStyle}>
          <DuplicatePageIcon size={15} />
        </button>
        {hasPageEdits && (
          <button
            type="button"
            className="pk-btn pk-btn-danger"
            onClick={onClearPageEdits}
            title="Clear all edits on this page"
            aria-label="Clear all edits on this page"
            style={{ ...flatIconButtonStyle, color: 'var(--pk-danger-text)' }}
          >
            <ClearIcon size={15} /> Clear
          </button>
        )}
      </div>

      {tool === 'shape' && (
        <>
          <div aria-hidden="true" style={DIVIDER_STYLE} />
          <div className="pk-panel-in pk-toolbar-group" style={{ gap: 10 }}>
            <ShapeKindPicker value={shapeKind} onChange={onShapeKindChange} />
            {isClosedShape(shapeKind) && (
              <FillOutlineToggle strokeOnly={shapeStrokeOnly} onChange={onShapeStrokeOnlyChange} />
            )}
            <ColorSwatchRow color={shapeColor} onChange={onShapeColorChange} label="Color" />
          </div>
        </>
      )}

      {tool === 'draw' && (
        <>
          <div aria-hidden="true" style={DIVIDER_STYLE} />
          <div className="pk-panel-in pk-toolbar-group" style={{ gap: 10 }}>
            <BrushSizePicker sizes={PEN_SIZES} value={penSize} onChange={onPenSizeChange} label="Size" />
            <ColorSwatchRow color={penColor} onChange={onPenColorChange} label="Color" />
          </div>
        </>
      )}

      {tool === 'highlight' && (
        <>
          <div aria-hidden="true" style={DIVIDER_STYLE} />
          <div className="pk-panel-in pk-toolbar-group" style={{ gap: 10 }}>
            <BrushSizePicker sizes={HIGHLIGHT_SIZES} value={highlightSize} onChange={onHighlightSizeChange} label="Width" />
            <ColorSwatchRow color={highlightColor} onChange={onHighlightColorChange} label="Color" />
          </div>
        </>
      )}

      {selectedOverlay && selectedOverlay.type === 'text' && (
        <>
          <div aria-hidden="true" style={DIVIDER_STYLE} />
          <TextOverlayControls overlay={selectedOverlay} onUpdate={onUpdateSelected} />
        </>
      )}

      {selectedOverlay && selectedOverlay.type === 'shape' && (
        <>
          <div aria-hidden="true" style={DIVIDER_STYLE} />
          <ShapeOverlayControls overlay={selectedOverlay} onUpdate={onUpdateSelected} />
        </>
      )}

      {selectedOverlay && selectedOverlay.type === 'draw' && (
        <>
          <div aria-hidden="true" style={DIVIDER_STYLE} />
          <DrawOverlayControls overlay={selectedOverlay} onUpdate={onUpdateSelected} />
        </>
      )}

      {selectedOverlay && selectedOverlay.type === 'image' && (
        <>
          <div aria-hidden="true" style={DIVIDER_STYLE} />
          <ImageOverlayControls overlay={selectedOverlay} onUpdate={onUpdateSelected} onRotate={onRotateSelectedImage} />
        </>
      )}

      {selectedOverlay && (
        <div role="group" aria-label="Selected element" className="pk-panel-in pk-toolbar-group pk-toolbar-selected-actions" style={{ marginLeft: 'auto' }}>
          <button type="button" className="pk-btn" aria-label="Duplicate" title="Duplicate (Ctrl+D)" onClick={onDuplicateSelected} style={flatIconButtonStyle}>
            <DuplicateIcon size={15} />
          </button>
          <button type="button" className="pk-btn" aria-label="Bring to front" title="Bring to front" onClick={onBringToFront} style={flatIconButtonStyle}>
            <LayerFrontIcon size={15} />
          </button>
          <button type="button" className="pk-btn" aria-label="Send to back" title="Send to back" onClick={onSendToBack} style={flatIconButtonStyle}>
            <LayerBackIcon size={15} />
          </button>
          <button
            type="button"
            className="pk-btn pk-btn-danger"
            onClick={onDeleteSelected}
            title="Delete"
            style={{ ...flatIconButtonStyle, color: 'var(--pk-danger-text)' }}
          >
            <TrashIcon size={15} /> Delete
          </button>
        </div>
      )}
    </div>
  );
}

function FillOutlineToggle({ strokeOnly, onChange }: { strokeOnly: boolean; onChange: (value: boolean) => void }) {
  return (
    <div role="group" aria-label="Shape style" style={{ display: 'flex', gap: 3 }}>
      <button
        type="button"
        className="pk-btn"
        aria-pressed={!strokeOnly}
        onClick={() => onChange(false)}
        style={toggleButtonStyle(!strokeOnly)}
      >
        Fill
      </button>
      <button
        type="button"
        className="pk-btn"
        aria-pressed={strokeOnly}
        onClick={() => onChange(true)}
        style={toggleButtonStyle(strokeOnly)}
      >
        Outline
      </button>
    </div>
  );
}

function BrushSizePicker({
  sizes,
  value,
  onChange,
  label,
}: {
  sizes: number[];
  value: number;
  onChange: (size: number) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
      <span aria-hidden="true" style={{ fontSize: 12, fontWeight: 600, color: 'var(--pk-text-secondary)' }}>
        {label}
      </span>
      {sizes.map((size) => {
        const active = Math.abs(value - size) < 1;
        const dotSize = Math.min(18, Math.max(5, Math.round(size * 0.6)));
        return (
          <button
            key={size}
            type="button"
            className="pk-btn"
            aria-label={`${label} ${size}`}
            aria-pressed={active}
            title={`${size}px`}
            onClick={() => onChange(size)}
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              border: active ? '1px solid var(--pk-primary)' : '1px solid var(--pk-border)',
              backgroundColor: active ? 'var(--pk-primary-soft)' : 'var(--pk-surface)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: dotSize,
                height: dotSize,
                borderRadius: '50%',
                backgroundColor: active ? 'var(--pk-primary)' : 'var(--pk-text-secondary)',
              }}
            />
          </button>
        );
      })}
    </div>
  );
}

function OpacityControl({
  value,
  onChange,
}: {
  value: number;
  onChange: (opacity: number, options?: { skipHistory?: boolean }) => void;
}) {
  const dragStartedRef = useRef(false);
  const pct = Math.round(Math.min(1, Math.max(0.1, value)) * 100);
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: 'var(--pk-text-secondary)', whiteSpace: 'nowrap' }}>
      Opacity
      <input
        type="range"
        min={10}
        max={100}
        step={5}
        value={pct}
        aria-label="Opacity"
        onPointerDown={() => {
          dragStartedRef.current = false;
        }}
        onPointerUp={() => {
          dragStartedRef.current = false;
        }}
        onBlur={() => {
          dragStartedRef.current = false;
        }}
        onChange={(e) => {
          const skipHistory = dragStartedRef.current;
          dragStartedRef.current = true;
          onChange(Number(e.target.value) / 100, skipHistory ? { skipHistory: true } : undefined);
        }}
        style={{ width: 68, accentColor: 'var(--pk-primary)', cursor: 'pointer' }}
      />
      <span style={{ fontSize: 11.5, color: 'var(--pk-text-muted)', minWidth: 32, textAlign: 'right' }}>{pct}%</span>
    </label>
  );
}

function ShapeOverlayControls({
  overlay,
  onUpdate,
}: {
  overlay: ShapeOverlay;
  onUpdate: (patch: OverlayPatch, options?: { skipHistory?: boolean }) => void;
}) {
  return (
    <div role="group" aria-label="Shape properties" className="pk-panel-in pk-toolbar-group" style={{ gap: 10 }}>
      {isClosedShape(overlay.shape) && (
        <FillOutlineToggle strokeOnly={Boolean(overlay.strokeOnly)} onChange={(strokeOnly) => onUpdate({ strokeOnly })} />
      )}
      <ColorSwatchRow color={overlay.color} onChange={(color) => onUpdate({ color })} label="Color" />
      <OpacityControl value={overlay.opacity ?? 1} onChange={(opacity, options) => onUpdate({ opacity }, options)} />
    </div>
  );
}

function DrawOverlayControls({
  overlay,
  onUpdate,
}: {
  overlay: DrawOverlay;
  onUpdate: (patch: OverlayPatch, options?: { skipHistory?: boolean }) => void;
}) {
  const sizes = overlay.opacity < 0.8 ? HIGHLIGHT_SIZES : PEN_SIZES;
  return (
    <div role="group" aria-label="Drawing properties" className="pk-panel-in pk-toolbar-group" style={{ gap: 10 }}>
      <BrushSizePicker sizes={sizes} value={overlay.strokeWidth} onChange={(strokeWidth) => onUpdate({ strokeWidth })} label="Size" />
      <ColorSwatchRow color={overlay.color} onChange={(color) => onUpdate({ color })} label="Color" />
      <OpacityControl value={overlay.opacity} onChange={(opacity, options) => onUpdate({ opacity }, options)} />
    </div>
  );
}

function ImageOverlayControls({
  overlay,
  onUpdate,
  onRotate,
}: {
  overlay: ImageOverlay;
  onUpdate: (patch: OverlayPatch, options?: { skipHistory?: boolean }) => void;
  onRotate: () => void;
}) {
  return (
    <div role="group" aria-label="Photo properties" className="pk-panel-in pk-toolbar-group" style={{ gap: 10 }}>
      <button type="button" className="pk-btn" onClick={onRotate} title="Rotate 90° clockwise" style={flatIconButtonStyle}>
        <RotateRightIcon size={15} /> Rotate 90°
      </button>
      <OpacityControl value={overlay.opacity ?? 1} onChange={(opacity, options) => onUpdate({ opacity }, options)} />
    </div>
  );
}

function TextOverlayControls({
  overlay,
  onUpdate,
}: {
  overlay: TextOverlay;
  onUpdate: (patch: OverlayPatch, options?: { skipHistory?: boolean }) => void;
}) {
  const formatSize = (value: number) => String(Math.round(value * 100) / 100);
  const [sizeInput, setSizeInput] = useState(() => formatSize(overlay.fontSize));

  useEffect(() => {
    setSizeInput((prev) => {
      const parsed = Number(prev);
      if (prev.trim() !== '' && Number.isFinite(parsed) && parsed === overlay.fontSize) {
        return prev;
      }
      return formatSize(overlay.fontSize);
    });
  }, [overlay.id, overlay.fontSize]);

  const isBold = overlay.fontWeight === 'bold';
  const isItalic = overlay.fontStyle === 'italic';
  const isUnderline = Boolean(overlay.underline);
  const hasBg = Boolean(overlay.backgroundColor);

  return (
    <div role="group" aria-label="Text properties" className="pk-panel-in pk-toolbar-group" style={{ gap: 8 }}>
      <select
        className="pk-input"
        aria-label="Font family"
        value={overlay.fontFamily ?? 'sans'}
        onChange={(e) => {
          const val = e.target.value;
          if (val === 'sans' || val === 'serif' || val === 'mono') {
            onUpdate({ fontFamily: val as FontFamilyKey });
          }
        }}
        style={{
          padding: '6px 8px',
          borderRadius: 7,
          border: '1px solid var(--pk-input-border)',
          backgroundColor: 'var(--pk-input-bg)',
          color: 'var(--pk-input-text)',
          fontSize: 12.5,
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        <option value="sans">Sans</option>
        <option value="serif">Serif</option>
        <option value="mono">Mono</option>
      </select>

      <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: 'var(--pk-text-secondary)' }}>
        Size
        <input
          type="number"
          step="any"
          className="pk-input"
          value={sizeInput}
          onChange={(e) => {
            const raw = e.target.value;
            setSizeInput(raw);
            if (raw.trim() === '') return;
            const parsed = Number(raw);
            if (!Number.isFinite(parsed) || parsed <= 0) return;
            onUpdate({ fontSize: parsed });
          }}
          onBlur={() => {
            const parsed = Number(sizeInput);
            if (sizeInput.trim() === '' || !Number.isFinite(parsed) || parsed <= 0) {
              setSizeInput(formatSize(overlay.fontSize));
            }
          }}
          style={{
            width: 60,
            padding: '6px 7px',
            borderRadius: 7,
            border: '1px solid var(--pk-input-border)',
            backgroundColor: 'var(--pk-input-bg)',
            color: 'var(--pk-input-text)',
            fontSize: 12.5,
          }}
        />
      </label>

      <div style={{ display: 'flex', gap: 3 }}>
        <button
          type="button"
          className="pk-btn"
          aria-label="Bold"
          title="Bold"
          aria-pressed={isBold}
          onClick={() => onUpdate({ fontWeight: isBold ? 'normal' : 'bold' })}
          style={{ ...toggleButtonStyle(isBold), fontWeight: 800, minWidth: 30, justifyContent: 'center' }}
        >
          B
        </button>
        <button
          type="button"
          className="pk-btn"
          aria-label="Italic"
          title="Italic"
          aria-pressed={isItalic}
          onClick={() => onUpdate({ fontStyle: isItalic ? 'normal' : 'italic' })}
          style={{ ...toggleButtonStyle(isItalic), fontStyle: 'italic', fontFamily: 'Georgia, serif', minWidth: 30, justifyContent: 'center' }}
        >
          I
        </button>
        <button
          type="button"
          className="pk-btn"
          aria-label="Underline"
          title="Underline"
          aria-pressed={isUnderline}
          onClick={() => onUpdate({ underline: !isUnderline })}
          style={{ ...toggleButtonStyle(isUnderline), textDecoration: 'underline', minWidth: 30, justifyContent: 'center' }}
        >
          U
        </button>
      </div>

      <div style={{ display: 'flex', gap: 3 }}>
        {(['left', 'center', 'right'] as const).map((align) => {
          const active = overlay.align === align;
          return (
            <button
              key={align}
              type="button"
              className="pk-btn"
              aria-label={`Align ${align}`}
              title={`Align ${align}`}
              aria-pressed={active}
              onClick={() => onUpdate({ align })}
              style={{
                ...toggleButtonStyle(active),
                textTransform: 'capitalize',
              }}
            >
              {align}
            </button>
          );
        })}
      </div>

      <ColorSwatchRow color={overlay.color} onChange={(color) => onUpdate({ color })} label="Color" />

      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <span aria-hidden="true" style={{ fontSize: 12, fontWeight: 600, color: 'var(--pk-text-secondary)' }}>
          Bg
        </span>
        <button
          type="button"
          className="pk-btn"
          aria-pressed={!hasBg}
          title="Transparent background"
          onClick={() => onUpdate({ backgroundColor: undefined })}
          style={{ ...toggleButtonStyle(!hasBg), padding: '6px 8px', fontSize: 11.5 }}
        >
          None
        </button>
        <input
          type="color"
          className="pk-color-input"
          aria-label="Text background color"
          title="Text background color"
          value={overlay.backgroundColor || '#ffffff'}
          onChange={(e) => onUpdate({ backgroundColor: e.target.value })}
          style={{
            width: 24,
            height: 24,
            padding: 0,
            border: hasBg ? '2px solid var(--pk-primary)' : '1px solid var(--pk-border-hover)',
            borderRadius: '50%',
            background: 'none',
            cursor: 'pointer',
          }}
        />
      </div>

      <OpacityControl value={overlay.opacity ?? 1} onChange={(opacity, options) => onUpdate({ opacity }, options)} />
    </div>
  );
}

const toggleButtonStyle = (active: boolean): React.CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  gap: 5,
  padding: '6px 9px',
  borderRadius: 8,
  border: active ? '1px solid var(--pk-primary)' : '1px solid var(--pk-border)',
  backgroundColor: active ? 'var(--pk-primary-soft)' : 'var(--pk-surface)',
  color: active ? 'var(--pk-primary-text)' : 'var(--pk-text-secondary)',
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
});

const flatIconButtonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 5,
  padding: '7px 10px',
  borderRadius: 8,
  border: '1px solid var(--pk-border)',
  backgroundColor: 'var(--pk-surface)',
  color: 'var(--pk-text-secondary)',
  fontSize: 12.5,
  fontWeight: 600,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};
