// Tool switcher + contextual properties for the selected tool/overlay.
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
import { clampFinite } from '../lib/validation';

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

// #5a46e0 (not the lighter #6d5bff brand accent) on the #eef0ff tint: the
// lighter accent only reaches ~4:1 contrast there, just under the WCAG AA
// 4.5:1 text minimum. This darker shade clears it with room to spare.
const ACTIVE_TEXT = '#5a46e0';

const DIVIDER_STYLE: React.CSSProperties = {
  width: 1,
  alignSelf: 'stretch',
  backgroundColor: '#e7e9f6',
  margin: '2px 0',
};

const toolButtonStyle = (active: boolean): React.CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '8px 12px',
  borderRadius: 8,
  border: active ? '1px solid #6d5bff' : '1px solid transparent',
  backgroundColor: active ? '#eef0ff' : 'transparent',
  color: active ? ACTIVE_TEXT : '#3c4266',
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
  boxShadow: active ? '0 2px 6px rgba(109,91,255,0.18)' : 'none',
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
        gap: 14,
        padding: '10px 16px',
        borderBottom: '1px solid #dde3f5',
        backgroundColor: '#fff',
      }}
    >
      <div role="group" aria-label="Editing tools" style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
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

      <div style={{ display: 'flex', gap: 4 }}>
        <button type="button" className="pk-btn" onClick={onInsertPage} style={flatIconButtonStyle}>
          <InsertPageIcon size={15} /> Insert page
        </button>
        <button
          type="button"
          className="pk-btn"
          onClick={onUndo}
          disabled={!canUndo}
          style={{ ...flatIconButtonStyle, opacity: canUndo ? 1 : 0.45, cursor: canUndo ? 'pointer' : 'default' }}
        >
          <UndoIcon size={15} /> Undo
        </button>
      </div>

      {tool === 'shape' && (
        <div className="pk-panel-in" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <ShapeKindPicker value={shapeKind} onChange={onShapeKindChange} />
          <ColorSwatchRow color={shapeColor} onChange={onShapeColorChange} label="Color" />
        </div>
      )}

      {selectedOverlay && selectedOverlay.type === 'text' && (
        <TextOverlayControls overlay={selectedOverlay} onUpdate={onUpdateSelected} />
      )}

      {selectedOverlay && (
        <div role="group" aria-label="Selected element" className="pk-panel-in" style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 'auto' }}>
          <button type="button" className="pk-btn" aria-label="Bring to front" onClick={onBringToFront} style={flatIconButtonStyle}>
            <LayerFrontIcon size={15} />
          </button>
          <button type="button" className="pk-btn" aria-label="Send to back" onClick={onSendToBack} style={flatIconButtonStyle}>
            <LayerBackIcon size={15} />
          </button>
          <button type="button" className="pk-btn" onClick={onDeleteSelected} style={{ ...flatIconButtonStyle, color: '#b42334' }}>
            <TrashIcon size={15} /> Delete
          </button>
        </div>
      )}
    </div>
  );
}

function TextOverlayControls({ overlay, onUpdate }: { overlay: TextOverlay; onUpdate: (patch: OverlayPatch) => void }) {
  const MIN_BOX_SIZE = 16;

  return (
    <div role="group" aria-label="Text properties" className="pk-panel-in" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
      <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#5b6485' }}>
        Size
        <input
          type="number"
          min={8}
          max={160}
          value={Math.round(overlay.fontSize)}
          onChange={(e) => {
            const nextFontSize = clampFinite(Number(e.target.value), 8, 160, overlay.fontSize);
            // Scale the box together with the font so typing a new size here
            // visibly resizes the text box too, not just the glyphs inside it.
            const scale = overlay.fontSize > 0 ? nextFontSize / overlay.fontSize : 1;
            onUpdate({
              fontSize: nextFontSize,
              width: Math.max(MIN_BOX_SIZE, overlay.width * scale),
              height: Math.max(MIN_BOX_SIZE, overlay.height * scale),
            });
          }}
          style={{ width: 54, padding: '6px 7px', borderRadius: 7, border: '1px solid #c3cdf0' }}
        />
      </label>
      <button
        type="button"
        className="pk-btn"
        aria-label="Bold"
        aria-pressed={overlay.fontWeight === 'bold'}
        onClick={() => onUpdate({ fontWeight: overlay.fontWeight === 'bold' ? 'normal' : 'bold' })}
        style={{ ...flatIconButtonStyle, fontWeight: 700, color: overlay.fontWeight === 'bold' ? ACTIVE_TEXT : '#3c4266' }}
      >
        B
      </button>
      {(['left', 'center', 'right'] as const).map((align) => (
        <button
          key={align}
          type="button"
          className="pk-btn"
          aria-label={`Align ${align}`}
          aria-pressed={overlay.align === align}
          onClick={() => onUpdate({ align })}
          style={{ ...flatIconButtonStyle, color: overlay.align === align ? ACTIVE_TEXT : '#3c4266', textTransform: 'capitalize' }}
        >
          {align}
        </button>
      ))}
      <ColorSwatchRow color={overlay.color} onChange={(color) => onUpdate({ color })} label="Color" />
    </div>
  );
}

const flatIconButtonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 5,
  padding: '7px 10px',
  borderRadius: 7,
  border: '1px solid #dde3f5',
  backgroundColor: '#fff',
  color: '#3c4266',
  fontSize: 12.5,
  cursor: 'pointer',
};
