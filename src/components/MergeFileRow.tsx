// A single row in the Merge PDF & Photos list — shows a thumbnail/icon,
// the filename, and reorder/remove controls. Mirrors the look of
// ImageThumbnailCard.tsx but as a horizontal list row (this tool mixes
// PDFs and photos, so a filename-first list reads more clearly than a
// photo grid).
import type { MergeItem } from '../lib/mergeFiles';
import { ArrowDownIcon, ArrowUpIcon, CloseIcon, PdfFileIcon } from './icons';

interface MergeFileRowProps {
  item: MergeItem;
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
    width: 26,
    height: 26,
    border: 'none',
    background: 'none',
    color: disabled ? 'var(--pk-border-hover)' : 'var(--pk-text-secondary)',
    cursor: disabled ? 'default' : 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    flexShrink: 0,
  };
}

export function MergeFileRow({ item, index, isFirst, isLast, onRemove, onMove, onDragStart, onDropOn }: MergeFileRowProps) {
  return (
    <div
      role="listitem"
      className="pk-card pk-merge-row"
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
        boxShadow: 'var(--pk-shadow-sm)',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          backgroundColor: 'var(--pk-overlay-bg)',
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
          flexShrink: 0,
        }}
      >
        {index + 1}
      </div>

      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: 9,
          overflow: 'hidden',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--pk-icon-tile-bg)',
          boxShadow: 'inset 0 0 0 1px var(--pk-border)',
        }}
      >
        {item.kind === 'image' && item.previewUrl ? (
          <img src={item.previewUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        ) : (
          <PdfFileIcon size={20} style={{ color: 'var(--pk-primary)' }} />
        )}
      </div>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
        <span
          title={item.name}
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: 'var(--pk-text)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {item.name}
        </span>
        <span style={{ fontSize: 11.5, color: 'var(--pk-text-muted)' }}>
          {item.kind === 'pdf' ? `PDF · ${item.pageCount ?? 1} page${item.pageCount === 1 ? '' : 's'}` : 'Photo'}
        </span>
      </div>

      <button type="button" className="pk-btn" aria-label="Move earlier" title="Move earlier" disabled={isFirst} onClick={() => onMove(index, -1)} style={iconButtonStyle(isFirst)}>
        <ArrowUpIcon size={13} />
      </button>
      <button type="button" className="pk-btn" aria-label="Move later" title="Move later" disabled={isLast} onClick={() => onMove(index, 1)} style={iconButtonStyle(isLast)}>
        <ArrowDownIcon size={13} />
      </button>
      <button
        type="button"
        className="pk-btn"
        aria-label={`Remove ${item.name}`}
        title={`Remove ${item.name}`}
        onClick={() => onRemove(item.id)}
        style={{
          width: 26,
          height: 26,
          borderRadius: '50%',
          border: 'none',
          backgroundColor: 'var(--pk-surface-subtle)',
          color: 'var(--pk-text-secondary)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <CloseIcon size={12} />
      </button>
    </div>
  );
}
