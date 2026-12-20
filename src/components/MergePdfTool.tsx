// "Merge PDF & Photos" tool: combine multiple PDFs and images, in any
// order the user picks, into a single downloadable PDF.
//
// This file is new and self-contained — it does not import from or modify
// ImageToPdfTool.tsx or PdfEditorTool.tsx, so it cannot affect either of
// those existing features.
import { useEffect, useRef, useState } from 'react';
import {
  ACCEPTED_MERGE_ACCEPT,
  buildMergedPdf,
  createMergeItem,
  MAX_IMAGE_FILE_BYTES,
  MAX_MERGE_FILES,
  MAX_PDF_FILE_BYTES,
  type MergeItem,
} from '../lib/mergeFiles';
import { DownloadIcon, UploadIcon } from './icons';
import { MergeFileRow } from './MergeFileRow';
import { UndoSnackbar, type UndoAction } from './UndoSnackbar';

export function MergePdfTool() {
  const [items, setItems] = useState<MergeItem[]>([]);
  const [filename, setFilename] = useState('Merged Document');
  const [isMerging, setIsMerging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const dragIndexRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
          return;
        }
        e.preventDefault();
        if (undoAction) {
          undoAction.undo();
          setUndoAction(null);
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undoAction]);

  async function addFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    setNotice(null);

    let overflowCount = 0;
    const room = Math.max(0, MAX_MERGE_FILES - items.length);
    const toValidate = files.slice(0, room);
    overflowCount = files.length - toValidate.length;

    const results = await Promise.allSettled(toValidate.map(createMergeItem));
    const added: MergeItem[] = [];
    const failures: string[] = [];
    results.forEach((r) => {
      if (r.status === 'fulfilled') added.push(r.value);
      else failures.push(r.reason instanceof Error ? r.reason.message : 'A file could not be added.');
    });

    if (!mountedRef.current) return;
    if (added.length > 0) {
      setItems((prev) => [...prev, ...added]);
    }

    if (failures.length > 0) {
      setError(failures.join(' '));
    } else if (overflowCount > 0) {
      setError(`Only ${MAX_MERGE_FILES} files can be combined at once; the rest were skipped.`);
    } else {
      setError(null);
    }
  }

  function removeItem(id: string) {
    const removed = items.find((item) => item.id === id);
    if (!removed) return;
    const index = items.findIndex((item) => item.id === id);
    setItems((prev) => prev.filter((item) => item.id !== id));
    setUndoAction({
      message: `Removed "${removed.name}"`,
      undo: () =>
        setItems((prev) => {
          const next = [...prev];
          next.splice(Math.min(index, next.length), 0, removed);
          return next;
        }),
    });
  }

  function moveItem(index: number, direction: -1 | 1) {
    setItems((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function reorderByDrag(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }

  async function handleMerge() {
    if (items.length === 0) return;
    setIsMerging(true);
    setError(null);
    setNotice(null);
    try {
      const result = await buildMergedPdf(items, filename);
      if (result.skipped.length > 0) {
        setNotice(
          `Merged ${result.mergedCount} file${result.mergedCount === 1 ? '' : 's'}. Skipped: ${result.skipped
            .map((s) => `${s.name} (${s.reason})`)
            .join(', ')}`,
        );
      } else {
        setNotice(`Merged ${result.mergedCount} file${result.mergedCount === 1 ? '' : 's'} into one PDF.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not merge these files. Please try again.');
    } finally {
      setIsMerging(false);
    }
  }

  function openFilePicker() {
    fileInputRef.current?.click();
  }

  const isMergeDisabled = items.length === 0 || isMerging;

  return (
    <div className="pk-merge-page" style={{ display: 'flex', flexDirection: 'column', gap: 22, padding: '32px 24px 40px', maxWidth: 1000, margin: '0 auto', width: '100%' }}>
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_MERGE_ACCEPT}
        multiple
        style={{ display: 'none' }}
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <div
        className="pk-dropzone"
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setDragOver(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
        }}
        onClick={openFilePicker}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFilePicker();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label={`Drop PDFs or photos here, or activate to choose files. Up to ${MAX_MERGE_FILES} files.`}
        style={{
          border: `2px dashed ${dragOver ? 'var(--pk-primary)' : 'var(--pk-border-hover)'}`,
          borderRadius: 18,
          padding: items.length > 0 ? '30px 20px' : '52px 20px',
          textAlign: 'center',
          cursor: 'pointer',
          backgroundColor: dragOver ? 'var(--pk-primary-soft)' : 'var(--pk-surface)',
          color: 'var(--pk-text-secondary)',
          boxShadow: dragOver ? '0 12px 30px var(--pk-accent-ring)' : 'var(--pk-shadow-md)',
          transition: 'background-color 160ms ease, border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease, padding 160ms ease',
          transform: dragOver ? 'scale(1.01)' : 'scale(1)',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            width: 58,
            height: 58,
            borderRadius: 16,
            background: 'var(--pk-icon-tile-bg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 14px',
            boxShadow: 'inset 0 0 0 1px var(--pk-border)',
          }}
        >
          <UploadIcon size={24} style={{ color: 'var(--pk-primary)' }} />
        </div>
        <div style={{ fontWeight: 700, color: 'var(--pk-text)', fontSize: 17, letterSpacing: '-0.01em' }}>
          {items.length > 0 ? 'Add more PDFs or photos' : 'Drop PDFs or photos here, or click to add'}
        </div>
        <div style={{ fontSize: 13.5, marginTop: 6, color: 'var(--pk-text-secondary)' }}>
          PDF, JPG, PNG or WEBP &middot; Up to {MAX_MERGE_FILES} files &middot; Drag rows below to reorder
        </div>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            backgroundColor: 'var(--pk-error-bg)',
            color: 'var(--pk-error-text)',
            border: '1px solid var(--pk-error-border)',
            borderRadius: 12,
            padding: '11px 16px',
            fontSize: 13.5,
          }}
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          style={{
            backgroundColor: 'var(--pk-surface-subtle)',
            color: 'var(--pk-text-secondary)',
            border: '1px solid var(--pk-divider)',
            borderRadius: 12,
            padding: '11px 16px',
            fontSize: 13.5,
          }}
        >
          {notice}
        </div>
      )}

      {items.length > 0 && (
        <section aria-label="Files to merge" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--pk-text-secondary)' }}>
              {items.length} file{items.length === 1 ? '' : 's'} ready
            </span>
            <span style={{ fontSize: 12, color: 'var(--pk-text-muted)' }}>Final PDF follows this order</span>
          </div>
          <div className="pk-merge-list" role="list" aria-label="Files to combine, in page order">
            {items.map((item, index) => (
              <MergeFileRow
                key={item.id}
                item={item}
                index={index}
                isFirst={index === 0}
                isLast={index === items.length - 1}
                onRemove={removeItem}
                onMove={moveItem}
                onDragStart={() => {
                  dragIndexRef.current = index;
                }}
                onDropOn={() => {
                  if (dragIndexRef.current !== null) reorderByDrag(dragIndexRef.current, index);
                  dragIndexRef.current = null;
                }}
              />
            ))}
          </div>
        </section>
      )}

      <div className="pk-merge-actions">
        <label className="pk-merge-filename-label" style={{ ...fieldLabelStyle, flex: '1 1 200px' }}>
          File name
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <input
              className="pk-input"
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              style={{ ...selectStyle, flex: 1, borderRadius: '9px 0 0 9px', borderRight: 'none' }}
              maxLength={100}
            />
            <span
              style={{
                padding: '10px 11px',
                borderRadius: '0 9px 9px 0',
                border: '1px solid var(--pk-input-border)',
                backgroundColor: 'var(--pk-surface-subtle)',
                color: 'var(--pk-text-muted)',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              .pdf
            </span>
          </div>
        </label>

        <button
          type="button"
          className="pk-btn pk-btn-primary pk-merge-create-btn"
          onClick={handleMerge}
          disabled={isMergeDisabled}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '11px 22px',
            borderRadius: 10,
            border: 'none',
            background: isMergeDisabled ? 'var(--pk-muted)' : 'var(--pk-primary-gradient)',
            color: isMergeDisabled ? 'var(--pk-text-secondary)' : '#fff',
            fontWeight: 700,
            fontSize: 14,
            cursor: isMergeDisabled ? 'default' : 'pointer',
            boxShadow: isMergeDisabled ? 'none' : '0 6px 18px rgba(99,85,255,0.28)',
          }}
        >
          {isMerging ? (
            <span className="pk-spinner" aria-hidden="true" style={{ width: 16, height: 16, margin: 0, borderWidth: 2 }} />
          ) : (
            <DownloadIcon size={16} />
          )}
          {isMerging ? 'Merging…' : `Merge Files${items.length ? ` (${items.length})` : ''}`}
        </button>
      </div>

      <div style={{ fontSize: 11.5, color: 'var(--pk-text-muted)', textAlign: 'center' }}>
        PDF up to {Math.round(MAX_PDF_FILE_BYTES / (1024 * 1024))} MB &middot; Photo up to {Math.round(MAX_IMAGE_FILE_BYTES / (1024 * 1024))} MB
      </div>

      <UndoSnackbar action={undoAction} onDismiss={() => setUndoAction(null)} />
    </div>
  );
}

const fieldLabelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  fontSize: 12,
  fontWeight: 600,
  color: 'var(--pk-text-secondary)',
};

const selectStyle: React.CSSProperties = {
  padding: '10px 12px',
  borderRadius: 9,
  border: '1px solid var(--pk-input-border)',
  fontSize: 13.5,
  color: 'var(--pk-input-text)',
  backgroundColor: 'var(--pk-input-bg)',
};
