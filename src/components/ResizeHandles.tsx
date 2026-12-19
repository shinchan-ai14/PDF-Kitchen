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
          onPointerDown={(e) => onResizeStart(e, overlay, handle)}
          style={{
            position: 'absolute',
            width: 11,
            height: 11,
            borderRadius: '50%',
            backgroundColor: '#fff',
            border: '1.5px solid #6d5bff',
            boxShadow: '0 2px 5px rgba(30,35,64,0.25)',
            cursor: `${handle}-resize`,
            top: handle.includes('n') ? -6 : undefined,
            bottom: handle.includes('s') ? -6 : undefined,
            left: handle.includes('w') ? -6 : undefined,
            right: handle.includes('e') ? -6 : undefined,
          }}
        />
      ))}
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onDelete(overlay.id);
        }}
        aria-label="Delete"
        style={{
          position: 'absolute',
          top: -22,
          right: -6,
          width: 18,
          height: 18,
          borderRadius: '50%',
          border: 'none',
          backgroundColor: '#1e2340',
          color: '#fff',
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
