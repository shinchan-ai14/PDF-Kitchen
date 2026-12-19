// Corner resize handles + delete button shown around a selected overlay.
import type { Overlay } from '../types/editor';
import { CloseIcon } from './icons';

export type Handle = 'nw' | 'ne' | 'sw' | 'se';
export const HANDLES: Handle[] = ['nw', 'ne', 'sw', 'se'];

interface ResizeHandlesProps {
  overlay: Overlay;
  onResizeStart: (e: React.PointerEvent<HTMLDivElement>, overlay: Overlay, handle: Handle) => void;
  onDelete: (id: string) => void;
}

export function ResizeHandles({ overlay, onResizeStart, onDelete }: ResizeHandlesProps) {
  return (
    <>
      {HANDLES.map((handle) => (
        <div
          key={handle}
          className="pk-resize-handle"
          onPointerDown={(e) => onResizeStart(e, overlay, handle)}
          style={{
            position: 'absolute',
            width: 12,
            height: 12,
            borderRadius: '50%',
            backgroundColor: '#fff',
            border: '2px solid var(--pk-primary)',
            boxShadow: '0 2px 6px rgba(27,32,58,0.28)',
            cursor: `${handle}-resize`,
            touchAction: 'none',
            top: handle.includes('n') ? -6 : undefined,
            bottom: handle.includes('s') ? -6 : undefined,
            left: handle.includes('w') ? -6 : undefined,
            right: handle.includes('e') ? -6 : undefined,
          }}
        />
      ))}
      <button
        type="button"
        className="pk-btn pk-overlay-delete"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onDelete(overlay.id);
        }}
        aria-label="Delete"
        title="Delete"
        style={{
          position: 'absolute',
          top: -24,
          right: -6,
          width: 20,
          height: 20,
          borderRadius: '50%',
          border: '1px solid rgba(255,255,255,0.2)',
          backgroundColor: 'var(--pk-overlay-bg)',
          color: 'var(--pk-overlay-text)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CloseIcon size={10} />
      </button>
    </>
  );
}
