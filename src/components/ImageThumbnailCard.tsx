// A single draggable thumbnail card in the Image → PDF reorder grid.
import type { ImageItem } from '../lib/exportPdf';
import { ArrowDownIcon, ArrowUpIcon, CloseIcon } from './icons';

interface ImageThumbnailCardProps {
  image: ImageItem;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  onRemove: (id: string) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onDragStart: () => void;
  onDropOn: () => void;
}

function iconButtonStyle(disabled: boolean): React.CSSProperties {
  return {
    width: 22,
    height: 22,
    border: 'none',
    background: 'none',
    color: disabled ? '#c3cdf0' : '#5b6485',
    cursor: disabled ? 'default' : 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 5,
  };
}

export function ImageThumbnailCard({ image, index, isFirst, isLast, onRemove, onMove, onDragStart, onDropOn }: ImageThumbnailCardProps) {
  return (
    <div
      className="pk-card"
      draggable
      onDragStart={onDragStart}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        onDropOn();
      }}
      style={{
        backgroundColor: '#fff',
        border: '1px solid #dde3f5',
        borderRadius: 12,
        overflow: 'hidden',
        position: 'relative',
        cursor: 'grab',
        boxShadow: '0 2px 8px rgba(30,35,64,0.06)',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 7,
          left: 7,
          backgroundColor: 'rgba(30,35,64,0.72)',
          color: '#fff',
          fontSize: 11,
          fontWeight: 700,
          borderRadius: 999,
          minWidth: 20,
          height: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 6px',
        }}
      >
        {index + 1}
      </div>
      <button
        type="button"
        className="pk-btn"
        aria-label={`Remove ${image.name}`}
        onClick={() => onRemove(image.id)}
        style={{
          position: 'absolute',
          top: 7,
          right: 7,
          width: 24,
          height: 24,
          borderRadius: '50%',
          border: 'none',
          backgroundColor: 'rgba(30,35,64,0.72)',
          color: '#fff',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CloseIcon size={12} />
      </button>
      <img src={image.dataUrl} alt={image.name} style={{ width: '100%', height: 120, objectFit: 'cover', display: 'block' }} />
      <div style={{ padding: '8px 9px', display: 'flex', alignItems: 'center', gap: 4, borderTop: '1px solid #f0f1fa' }}>
        <span style={{ fontSize: 11.5, color: '#5b6485', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
          {image.name}
        </span>
        <button type="button" className="pk-btn" aria-label="Move earlier" disabled={isFirst} onClick={() => onMove(index, -1)} style={iconButtonStyle(isFirst)}>
          <ArrowUpIcon size={12} />
        </button>
        <button type="button" className="pk-btn" aria-label="Move later" disabled={isLast} onClick={() => onMove(index, 1)} style={iconButtonStyle(isLast)}>
          <ArrowDownIcon size={12} />
        </button>
      </div>
    </div>
  );
}
