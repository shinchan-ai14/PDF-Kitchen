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
    width: 24,
    height: 24,
    border: 'none',
    background: 'none',
    color: disabled ? 'var(--pk-border-hover)' : 'var(--pk-text-secondary)',
    cursor: disabled ? 'default' : 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
  };
}

export function ImageThumbnailCard({ image, index, isFirst, isLast, onRemove, onMove, onDragStart, onDropOn }: ImageThumbnailCardProps) {
  return (
    <div
      role="listitem"
      className="pk-card"
      draggable
      onDragStart={onDragStart}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        onDropOn();
      }}
      style={{
        backgroundColor: 'var(--pk-surface)',
        border: '1px solid var(--pk-border)',
        borderRadius: 13,
        overflow: 'hidden',
        position: 'relative',
        cursor: 'grab',
        boxShadow: 'var(--pk-shadow-sm)',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 8,
          left: 8,
          backgroundColor: 'var(--pk-overlay-bg)',
          backdropFilter: 'blur(4px)',
          color: 'var(--pk-overlay-text)',
          fontSize: 11,
          fontWeight: 700,
          borderRadius: 999,
          minWidth: 22,
          height: 22,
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
        className="pk-btn pk-card-remove"
        aria-label={`Remove ${image.name}`}
        title={`Remove ${image.name}`}
        onClick={() => onRemove(image.id)}
        style={{
          position: 'absolute',
          top: 8,
          right: 8,
          width: 24,
          height: 24,
          borderRadius: '50%',
          border: 'none',
          backgroundColor: 'var(--pk-overlay-bg)',
          backdropFilter: 'blur(4px)',
          color: 'var(--pk-overlay-text)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CloseIcon size={12} />
      </button>
      <img src={image.dataUrl} alt={image.name} style={{ width: '100%', height: 126, objectFit: 'cover', display: 'block' }} />
      <div
        style={{
          padding: '8px 9px',
          display: 'flex',
          alignItems: 'center',
          gap: 3,
          borderTop: '1px solid var(--pk-divider)',
        }}
      >
        <span
          title={image.name}
          style={{
            fontSize: 11.5,
            fontWeight: 500,
            color: 'var(--pk-text-secondary)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            flex: 1,
          }}
        >
          {image.name}
        </span>
        <button type="button" className="pk-btn pk-card-move" aria-label="Move earlier" title="Move earlier" disabled={isFirst} onClick={() => onMove(index, -1)} style={iconButtonStyle(isFirst)}>
          <ArrowUpIcon size={12} />
        </button>
        <button type="button" className="pk-btn pk-card-move" aria-label="Move later" title="Move later" disabled={isLast} onClick={() => onMove(index, 1)} style={iconButtonStyle(isLast)}>
          <ArrowDownIcon size={12} />
        </button>
      </div>
    </div>
  );
}
