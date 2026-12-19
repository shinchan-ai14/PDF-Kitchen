// "Image to PDF" tool: turn a batch of photos into one PDF, one photo per page.
import { useEffect, useRef, useState } from 'react';
import { v4 as uuid } from 'uuid';
import { buildPdfFromImages, type ImageItem, type PageSizeOption } from '../lib/exportPdf';
import { DownloadIcon, UploadIcon } from './icons';
import { ImageThumbnailCard } from './ImageThumbnailCard';
import { UndoSnackbar, type UndoAction } from './UndoSnackbar';

const MAX_IMAGES = 60;
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png'];

function readImage(file: File): Promise<ImageItem> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onerror = () => reject(new Error(`"${file.name}" does not look like a valid image.`));
      img.onload = () => {
        resolve({ id: uuid(), name: file.name, dataUrl, width: img.naturalWidth, height: img.naturalHeight });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function ImageToPdfTool() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [pageSize, setPageSize] = useState<PageSizeOption>('fit');
  const [margin, setMargin] = useState(0);
  const [filename, setFilename] = useState('My Photos');
  const [isBuilding, setIsBuilding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const dragIndexRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mountedRef = useRef(true);

  // Tracks real mount/unmount only. This must stay in its own effect with an
  // empty dependency array — putting it in the keydown effect below (keyed on
  // undoAction) would re-run its cleanup on every undo-action change, not
  // just on unmount, permanently flipping mountedRef to false after the
  // first image removal and silently suppressing every error message after
  // that point.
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
    const accepted = files.filter((f) => ACCEPTED_TYPES.includes(f.type) && f.size <= MAX_IMAGE_BYTES);
    const rejectedCount = files.length - accepted.length;
    try {
      const results = await Promise.allSettled(accepted.map(readImage));
      const added: ImageItem[] = [];
      const failedNames: string[] = [];
      results.forEach((r, i) => {
        if (r.status === 'fulfilled') added.push(r.value);
        else failedNames.push(accepted[i].name);
      });

      // overflowCount is assigned (not accumulated) from a pure computation
      // over `prev`, so it's safe to read right after setImages even though
      // React may invoke this updater more than once in development.
      let overflowCount = 0;
      setImages((prev) => {
        const room = Math.max(0, MAX_IMAGES - prev.length);
        const toAdd = added.slice(0, room);
        overflowCount = added.length - toAdd.length;
        return [...prev, ...toAdd];
      });

      if (!mountedRef.current) return;
      if (rejectedCount > 0) {
        setError(`${rejectedCount} file${rejectedCount === 1 ? '' : 's'} skipped — only JPG and PNG photos up to 20 MB are supported.`);
      } else if (failedNames.length > 0) {
        setError(`Could not read: ${failedNames.join(', ')}.`);
      } else if (overflowCount > 0) {
        setError(`Only ${MAX_IMAGES} photos can be combined at once; the rest were skipped.`);
      } else {
        setError(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read one of those photos.');
    }
  }

  function removeImage(id: string) {
    const removed = images.find((img) => img.id === id);
    if (!removed) return;
    const index = images.findIndex((img) => img.id === id);
    setImages((prev) => prev.filter((img) => img.id !== id));
    setUndoAction({
      message: `Removed "${removed.name}"`,
      undo: () =>
        setImages((prev) => {
          const next = [...prev];
          next.splice(Math.min(index, next.length), 0, removed);
          return next;
        }),
    });
  }

  function moveImage(index: number, direction: -1 | 1) {
    setImages((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function reorderByDrag(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex) return;
    setImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }

  async function handleCreatePdf() {
    if (images.length === 0) return;
    setIsBuilding(true);
    setError(null);
    try {
      await buildPdfFromImages(images, pageSize, margin, filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build the PDF. Please try again.');
    } finally {
      setIsBuilding(false);
    }
  }

  function openFilePicker() {
    fileInputRef.current?.click();
  }

  const isCreateDisabled = images.length === 0 || isBuilding;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22, padding: '32px 24px 40px', maxWidth: 1000, margin: '0 auto', width: '100%' }}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg"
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
          // dragleave also fires when moving over a child element inside the
          // dropzone (the icon, the headline text); only clear the
          // highlight once the pointer has actually left the whole zone, or
          // the border flickers on/off while dragging across its contents.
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
        aria-label={`Drop photos here, or activate to choose files. JPG or PNG, up to ${MAX_IMAGES} photos.`}
        style={{
          border: `2px dashed ${dragOver ? 'var(--pk-primary)' : 'var(--pk-border-hover)'}`,
          borderRadius: 18,
          padding: images.length > 0 ? '30px 20px' : '52px 20px',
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
          {images.length > 0 ? 'Add more photos' : 'Drop photos here, or click to add'}
        </div>
        <div style={{ fontSize: 13.5, marginTop: 6, color: 'var(--pk-text-secondary)' }}>
          JPG or PNG &middot; Up to {MAX_IMAGES} photos &middot; Drag cards below to reorder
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

      {images.length > 0 && (
        <section aria-label="Selected photos" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--pk-text-secondary)' }}>
              {images.length} photo{images.length === 1 ? '' : 's'} ready
            </span>
            <span style={{ fontSize: 12, color: 'var(--pk-text-muted)' }}>
              One photo per page
            </span>
          </div>
          <div
            role="list"
            aria-label="Photos to combine, in page order"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
              gap: 16,
            }}
          >
            {images.map((img, index) => (
              <ImageThumbnailCard
                key={img.id}
                image={img}
                index={index}
                isFirst={index === 0}
                isLast={index === images.length - 1}
                onRemove={removeImage}
                onMove={moveImage}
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

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 18,
          alignItems: 'flex-end',
          backgroundColor: 'var(--pk-surface)',
          border: '1px solid var(--pk-border)',
          borderRadius: 16,
          padding: '18px 20px',
          boxShadow: 'var(--pk-shadow-sm)',
        }}
      >
        <label style={fieldLabelStyle}>
          Page size
          <select
            className="pk-input"
            value={pageSize}
            onChange={(e) => {
              const val = e.target.value;
              if (val === 'fit' || val === 'a4' || val === 'letter' || val === 'square') setPageSize(val);
            }}
            style={selectStyle}
          >
            <option value="fit">Fit to each photo</option>
            <option value="a4">A4</option>
            <option value="letter">US Letter</option>
            <option value="square">Square</option>
          </select>
        </label>

        {pageSize !== 'fit' && (
          <label style={fieldLabelStyle} className="pk-panel-in">
            Margin
            <select className="pk-input" value={margin} onChange={(e) => setMargin(Number(e.target.value))} style={selectStyle}>
              <option value={0}>None</option>
              <option value={18}>Small</option>
              <option value={36}>Medium</option>
            </select>
          </label>
        )}

        <label style={{ ...fieldLabelStyle, flex: '1 1 200px' }}>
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
          className="pk-btn pk-btn-primary"
          onClick={handleCreatePdf}
          disabled={isCreateDisabled}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '11px 22px',
            borderRadius: 10,
            border: 'none',
            background: isCreateDisabled ? 'var(--pk-muted)' : 'var(--pk-primary-gradient)',
            color: isCreateDisabled ? 'var(--pk-text-secondary)' : '#fff',
            fontWeight: 700,
            fontSize: 14,
            cursor: isCreateDisabled ? 'default' : 'pointer',
            boxShadow: isCreateDisabled ? 'none' : '0 6px 18px rgba(99,85,255,0.28)',
          }}
        >
          <DownloadIcon size={16} />
          {isBuilding ? 'Building…' : `Create PDF${images.length ? ` (${images.length})` : ''}`}
        </button>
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
