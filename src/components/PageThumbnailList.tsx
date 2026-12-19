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
    <div
      style={{
        width: 148,
        flexShrink: 0,
        borderRight: '1px solid #dde3f5',
        overflowY: 'auto',
        padding: 12,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      {pages.map((page) => {
        const isActive = page.id === currentPageId;
        return (
          <div
            key={page.id}
            onClick={() => onSelect(page.id)}
            role="button"
            tabIndex={0}
            style={{
              position: 'relative',
              border: isActive ? '2px solid #6d5bff' : '1px solid #dde3f5',
              borderRadius: 6,
              overflow: 'hidden',
              cursor: 'pointer',
              backgroundColor: '#fff',
            }}
          >
            <img src={page.baseImage} alt={`Page ${page.pageNumber} thumbnail`} style={{ width: '100%', display: 'block' }} />
            <div
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                backgroundColor: 'rgba(30,35,64,0.65)',
                color: '#fff',
                fontSize: 11,
                padding: '2px 6px',
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <span>Page {page.pageNumber}</span>
              {page.overlays.length > 0 && <span>{page.overlays.length} edit{page.overlays.length === 1 ? '' : 's'}</span>}
            </div>
            {pages.length > 1 && (
              <button
                type="button"
                aria-label={`Remove page ${page.pageNumber}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(page.id);
                }}
                style={{
                  position: 'absolute',
                  top: 4,
                  right: 4,
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  border: 'none',
                  backgroundColor: 'rgba(30,35,64,0.65)',
                  color: '#fff',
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
    </div>
  );
}
