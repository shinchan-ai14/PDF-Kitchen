// Tool switcher + contextual properties for the selected tool/overlay.
import { useEffect, useState } from 'react';
import type { Overlay, OverlayPatch, ShapeKind, TextOverlay, ToolId } from '../types/editor';
import {
  ImageToolIcon,
  InsertPageIcon,
  LayerBackIcon,
  LayerFrontIcon,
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
  selectedOverlay: Overlay | null;
  onUpdateSelected: (patch: OverlayPatch) => void;
  onDeleteSelected: () => void;
  onBringToFront: () => void;
  onSendToBack: () => void;
  onInsertPage: () => void;
  canUndo: boolean;
  onUndo: () => void;
}

const DIVIDER_STYLE: React.CSSProperties = {
  width: 1,
  alignSelf: 'stretch',
  backgroundColor: 'var(--pk-divider)',
  margin: '3px 0',
};

const toolButtonStyle = (active: boolean): React.CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '7px 12px',
  borderRadius: 8,
  border: active ? '1px solid var(--pk-primary)' : '1px solid transparent',
  backgroundColor: active ? 'var(--pk-primary-soft)' : 'transparent',
  color: active ? 'var(--pk-primary-text)' : 'var(--pk-text-secondary)',
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
  boxShadow: active ? '0 2px 8px var(--pk-accent-ring)' : 'none',
});

export function EditorToolbar({
  tool,
  onToolChange,
  shapeKind,
  onShapeKindChange,
  shapeColor,
  onShapeColorChange,
  selectedOverlay,
  onUpdateSelected,
  onDeleteSelected,
  onBringToFront,
  onSendToBack,
  onInsertPage,
  canUndo,
  onUndo,
}: EditorToolbarProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 12,
        padding: '9px 18px',
        borderBottom: '1px solid var(--pk-border)',
        backgroundColor: 'var(--pk-toolbar-bg)',
      }}
    >
      <div
        role="group"
        aria-label="Editing tools"
        style={{
          display: 'flex',
          gap: 3,
          flexWrap: 'wrap',
          padding: 3,
          borderRadius: 10,
          backgroundColor: 'var(--pk-tab-track)',
        }}
      >
        <button type="button" className="pk-btn" aria-pressed={tool === 'select'} style={toolButtonStyle(tool === 'select')} onClick={() => onToolChange('select')}>
          <SelectIcon size={15} /> Select
        </button>
        <button type="button" className="pk-btn" aria-pressed={tool === 'text'} style={toolButtonStyle(tool === 'text')} onClick={() => onToolChange('text')}>
          <TextToolIcon size={15} /> Add text
        </button>
        <button type="button" className="pk-btn" aria-pressed={tool === 'image'} style={toolButtonStyle(tool === 'image')} onClick={() => onToolChange('image')}>
          <ImageToolIcon size={15} /> Add photo
        </button>
        <button type="button" className="pk-btn" aria-pressed={tool === 'shape'} style={toolButtonStyle(tool === 'shape')} onClick={() => onToolChange('shape')}>
          <ShapesIcon size={15} /> Add shape
        </button>
      </div>

      <div aria-hidden="true" style={DIVIDER_STYLE} />

      <div style={{ display: 'flex', gap: 6 }}>
        <button type="button" className="pk-btn" onClick={onInsertPage} style={flatIconButtonStyle}>
          <InsertPageIcon size={15} /> Insert page
        </button>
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
      </div>

      {tool === 'shape' && (
        <>
          <div aria-hidden="true" style={DIVIDER_STYLE} />
          <div className="pk-panel-in" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <ShapeKindPicker value={shapeKind} onChange={onShapeKindChange} />
            <ColorSwatchRow color={shapeColor} onChange={onShapeColorChange} label="Color" />
          </div>
        </>
      )}

      {selectedOverlay && selectedOverlay.type === 'text' && (
        <>
          <div aria-hidden="true" style={DIVIDER_STYLE} />
          <TextOverlayControls overlay={selectedOverlay} onUpdate={onUpdateSelected} />
        </>
      )}

      {selectedOverlay && (
        <div role="group" aria-label="Selected element" className="pk-panel-in" style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 'auto' }}>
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
            style={{ ...flatIconButtonStyle, color: 'var(--pk-danger-text)' }}
          >
            <TrashIcon size={15} /> Delete
          </button>
        </div>
      )}
    </div>
  );
}

function TextOverlayControls({ overlay, onUpdate }: { overlay: TextOverlay; onUpdate: (patch: OverlayPatch) => void }) {
  const MIN_BOX_SIZE = 16;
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

  return (
    <div role="group" aria-label="Text properties" className="pk-panel-in" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: 'var(--pk-text-secondary)' }}>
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
            // Scale the box together with the font so typing a new size here
            // visibly resizes the text box too, not just the glyphs inside it.
            const scale = overlay.fontSize > 0 ? parsed / overlay.fontSize : 1;
            onUpdate({
              fontSize: parsed,
              width: Math.max(MIN_BOX_SIZE, overlay.width * scale),
              height: Math.max(MIN_BOX_SIZE, overlay.height * scale),
            });
          }}
          onBlur={() => {
            const parsed = Number(sizeInput);
            if (sizeInput.trim() === '' || !Number.isFinite(parsed) || parsed <= 0) {
              setSizeInput(formatSize(overlay.fontSize));
            }
          }}
          style={{
            width: 64,
            padding: '6px 8px',
            borderRadius: 7,
            border: '1px solid var(--pk-input-border)',
            backgroundColor: 'var(--pk-input-bg)',
            color: 'var(--pk-input-text)',
            fontSize: 12.5,
          }}
        />
      </label>
      <button
        type="button"
        className="pk-btn"
        aria-label="Bold"
        title="Bold"
        aria-pressed={overlay.fontWeight === 'bold'}
        onClick={() => onUpdate({ fontWeight: overlay.fontWeight === 'bold' ? 'normal' : 'bold' })}
        style={{
          ...flatIconButtonStyle,
          fontWeight: 700,
          borderColor: overlay.fontWeight === 'bold' ? 'var(--pk-primary)' : 'var(--pk-border)',
          backgroundColor: overlay.fontWeight === 'bold' ? 'var(--pk-primary-soft)' : 'var(--pk-surface)',
          color: overlay.fontWeight === 'bold' ? 'var(--pk-primary-text)' : 'var(--pk-text-secondary)',
        }}
      >
        B
      </button>
      <div style={{ display: 'flex', gap: 3 }}>
        {(['left', 'center', 'right'] as const).map((align) => {
          const active = overlay.align === align;
          return (
            <button
              key={align}
              type="button"
              className="pk-btn"
              aria-label={`Align ${align}`}
              aria-pressed={active}
              onClick={() => onUpdate({ align })}
              style={{
                ...flatIconButtonStyle,
                borderColor: active ? 'var(--pk-primary)' : 'var(--pk-border)',
                backgroundColor: active ? 'var(--pk-primary-soft)' : 'var(--pk-surface)',
                color: active ? 'var(--pk-primary-text)' : 'var(--pk-text-secondary)',
                textTransform: 'capitalize',
              }}
            >
              {align}
            </button>
          );
        })}
      </div>
      <ColorSwatchRow color={overlay.color} onChange={(color) => onUpdate({ color })} label="Color" />
    </div>
  );
}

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
};
