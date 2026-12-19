// Left sidebar: thumbnail list of pages, with per-page delete.
import type { EditorPage } from '../types/editor';
import { CloseIcon } from './icons';

interface PageThumbnailListProps {
  pages: EditorPage[];
  currentPageId: string;
  onSelect: (pageId: string) => void;
  onDelete: (pageId: string) => void;
}

export function PageThumbnailList({ pages, currentPageId, onSelect, onDelete }: PageThumbnailListProps) {
  return (
    <aside
      aria-label="Pages"
      style={{
        width: 168,
        flexShrink: 0,
        borderRight: '1px solid var(--pk-border)',
        backgroundColor: 'var(--pk-surface-subtle)',
        overflowY: 'auto',
        padding: 14,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          color: 'var(--pk-text-muted)',
          padding: '0 2px',
        }}
      >
        Pages ({pages.length})
      </div>
      {pages.map((page) => {
        const isActive = page.id === currentPageId;
        return (
          <div
            key={page.id}
            className="pk-card"
            onClick={() => onSelect(page.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(page.id);
              }
            }}
            role="button"
            tabIndex={0}
            aria-current={isActive ? 'page' : undefined}
            aria-label={`Page ${page.pageNumber}${page.overlays.length ? `, ${page.overlays.length} edit${page.overlays.length === 1 ? '' : 's'}` : ''}`}
            style={{
              position: 'relative',
              border: isActive ? '2px solid var(--pk-primary)' : '1px solid var(--pk-border)',
              borderRadius: 10,
              overflow: 'hidden',
              cursor: 'pointer',
              backgroundColor: '#fff',
              boxShadow: isActive ? '0 0 0 3px var(--pk-accent-ring), var(--pk-shadow-sm)' : 'var(--pk-shadow-sm)',
            }}
          >
            <img src={page.baseImage} alt={`Page ${page.pageNumber} thumbnail`} style={{ width: '100%', display: 'block' }} />
            <div
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                backgroundColor: 'var(--pk-overlay-bg)',
                backdropFilter: 'blur(4px)',
                color: 'var(--pk-overlay-text)',
                fontSize: 11,
                fontWeight: 600,
                padding: '4px 8px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>Page {page.pageNumber}</span>
              {page.overlays.length > 0 && (
                <span
                  style={{
                    fontSize: 10,
                    padding: '1px 5px',
                    borderRadius: 999,
                    backgroundColor: 'rgba(255,255,255,0.2)',
                  }}
                >
                  {page.overlays.length}
                </span>
              )}
            </div>
            {pages.length > 1 && (
              <button
                type="button"
                className="pk-btn"
                aria-label={`Remove page ${page.pageNumber}`}
                title={`Remove page ${page.pageNumber}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(page.id);
                }}
                style={{
                  position: 'absolute',
                  top: 6,
                  right: 6,
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  border: 'none',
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
            )}
          </div>
        );
      })}
    </aside>
  );
}
