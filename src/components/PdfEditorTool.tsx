// "Edit PDF" tool: open a PDF, add/edit text, add photos, and add shapes
// (including covering unwanted content), then export a flattened, edited PDF.
import { useEffect, useRef, useState } from 'react';
import { v4 as uuid } from 'uuid';
import { exportEditedPdf } from '../lib/exportPdf';
import { loadPdfAsPages, PdfLoadError } from '../lib/pdfjsSetup';
import type { EditorPage, Overlay, OverlayPatch, PageRect, ShapeKind, TextOverlay, ToolId } from '../types/editor';
import { EditorToolbar } from './EditorToolbar';
import {
  DEFAULT_TEXT_FONT_SIZE,
  DEFAULT_TEXT_HEIGHT,
  DEFAULT_TEXT_WIDTH,
  PageCanvasEditor,
} from './PageCanvasEditor';
import { PageThumbnailList } from './PageThumbnailList';
import { DownloadIcon } from './icons';
import { UndoSnackbar, type UndoAction } from './UndoSnackbar';
import { UploadPrompt } from './UploadPrompt';

/** Renumber every page 1..N by its position. pageNumber is display-only, but
 * must stay consistent after an insert or a delete anywhere but the end. */
function renumberPages(pages: EditorPage[]): EditorPage[] {
  return pages.map((page, index) => (page.pageNumber === index + 1 ? page : { ...page, pageNumber: index + 1 }));
}

export function PdfEditorTool() {
  const [pages, setPages] = useState<EditorPage[] | null>(null);
  const [currentPageId, setCurrentPageId] = useState<string | null>(null);
  const [tool, setTool] = useState<ToolId>('select');
  const [shapeKind, setShapeKind] = useState<ShapeKind>('rectangle');
  const [shapeColor, setShapeColor] = useState('#ffffff');
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [editingOverlayId, setEditingOverlayId] = useState<string | null>(null);
  const [filename, setFilename] = useState('Edited document');
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const loadRequestIdRef = useRef(0);
  const [pendingImagePoint, setPendingImagePoint] = useState<{ x: number; y: number } | null>(null);

  function runUndo() {
    if (undoAction) {
      undoAction.undo();
      setUndoAction(null);
    }
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        runUndo();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [undoAction]);

  const currentPage = pages?.find((p) => p.id === currentPageId) ?? null;
  const selectedOverlay = currentPage?.overlays.find((o) => o.id === selectedOverlayId) ?? null;

  function updateOverlays(pageId: string, updater: (overlays: Overlay[]) => Overlay[]) {
    setPages((prev) => prev && prev.map((p) => (p.id === pageId ? { ...p, overlays: updater(p.overlays) } : p)));
  }

  async function handlePdfFile(file: File) {
    setIsLoading(true);
    setError(null);
    const requestId = ++loadRequestIdRef.current;
    try {
      const loaded = await loadPdfAsPages(file);
      if (requestId !== loadRequestIdRef.current) return;
      setPages(loaded);
      setCurrentPageId(loaded[0]?.id ?? null);
      setSelectedOverlayId(null);
      setTool('select');
      setFilename(file.name.replace(/\.pdf$/i, '') || 'Edited document');
    } catch (err) {
      if (requestId !== loadRequestIdRef.current) return;
      setError(err instanceof PdfLoadError ? err.message : 'Could not open that PDF. It may be corrupted, password-protected, or not a PDF.');
    } finally {
      if (requestId === loadRequestIdRef.current) setIsLoading(false);
    }
  }

  function addTextAt(x: number, y: number) {
    if (!currentPage) return;
    const width = Math.min(DEFAULT_TEXT_WIDTH, currentPage.rasterWidth);
    const height = Math.min(DEFAULT_TEXT_HEIGHT, currentPage.rasterHeight);
    const overlay: TextOverlay = {
      id: uuid(),
      type: 'text',
      x: Math.min(Math.max(0, x), Math.max(0, currentPage.rasterWidth - width)),
      y: Math.min(Math.max(0, y), Math.max(0, currentPage.rasterHeight - height)),
      width,
      height,
      text: 'New text',
      fontSize: DEFAULT_TEXT_FONT_SIZE,
      color: '#2b2420',
      fontWeight: 'normal',
      align: 'left',
    };
    updateOverlays(currentPage.id, (overlays) => [...overlays, overlay]);
    setSelectedOverlayId(overlay.id);
    setEditingOverlayId(overlay.id);
    setTool('select');
  }

  function requestImageAt(x: number, y: number) {
    setPendingImagePoint({ x, y });
    imageInputRef.current?.click();
  }

  function handleImagePicked(file: File) {
    const point = pendingImagePoint;
    if (!currentPage || !point) return;
    setPendingImagePoint(null);
    const reader = new FileReader();
    reader.onerror = () => {
      setError(`Could not read "${file.name}".`);
      reader.abort();
    };
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onerror = () => {
        setError(`"${file.name}" is not a valid image.`);
      };
      img.onload = () => {
        const maxWidth = currentPage.rasterWidth * 0.35;
        const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
        const width = img.naturalWidth * scale;
        const height = img.naturalHeight * scale;
        const overlay: Overlay = {
          id: uuid(),
          type: 'image',
          x: Math.max(0, point.x - width / 2),
          y: Math.max(0, point.y - height / 2),
          width,
          height,
          src: dataUrl,
        };
        updateOverlays(currentPage.id, (overlays) => [...overlays, overlay]);
        setSelectedOverlayId(overlay.id);
        setTool('select');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  function addShape(rect: PageRect) {
    if (!currentPage) return;
    const overlay: Overlay = { id: uuid(), type: 'shape', shape: shapeKind, color: shapeColor, ...rect };
    updateOverlays(currentPage.id, (overlays) => [...overlays, overlay]);
    setTool('select');
    setSelectedOverlayId(overlay.id);
  }

  function updateOverlay(id: string, patch: OverlayPatch) {
    if (!currentPage) return;
    updateOverlays(currentPage.id, (overlays) =>
      overlays.map((o) => {
        if (o.id !== id) return o;
        const merged = { ...o, ...patch };
        // Validate that the merged result is still a consistent overlay of its type.
        if (merged.type === 'image' && typeof merged.src !== 'string') return o;
        if (merged.type === 'text' && (typeof merged.text !== 'string' || typeof merged.fontSize !== 'number'))
          return o;
        if (merged.type === 'shape' && typeof merged.shape !== 'string') return o;
        return merged as Overlay;
      }),
    );
  }

  function deleteOverlay(id: string) {
    if (!currentPage) return;
    const pageId = currentPage.id;
    const removed = currentPage.overlays.find((o) => o.id === id);
    if (!removed) return;
    updateOverlays(pageId, (overlays) => overlays.filter((o) => o.id !== id));
    setSelectedOverlayId(null);
    setUndoAction({
      message: 'Removed',
      undo: () =>
        updateOverlays(pageId, (overlays) => {
          // Re-append the removed overlay; order may shift slightly but data is never corrupted.
          return [...overlays, removed];
        }),
    });
  }

  function reorderOverlay(id: string, direction: 'front' | 'back') {
    if (!currentPage) return;
    updateOverlays(currentPage.id, (overlays) => {
      const index = overlays.findIndex((o) => o.id === id);
      if (index === -1) return overlays;
      const next = [...overlays];
      const [item] = next.splice(index, 1);
      if (direction === 'front') next.push(item);
      else next.unshift(item);
      return next;
    });
  }

  function deletePage(pageId: string) {
    if (!pages || pages.length <= 1) return;
    const index = pages.findIndex((p) => p.id === pageId);
    if (index === -1) return;
    const removed = pages[index];
    const next = renumberPages(pages.filter((p) => p.id !== pageId));
    setPages(next);
    if (currentPageId === pageId) {
      const fallback = next[Math.min(index, next.length - 1)];
      if (fallback) setCurrentPageId(fallback.id);
    }
    setUndoAction({
      message: `Removed page ${removed.pageNumber}`,
      undo: () =>
        setPages((prev) => {
          if (!prev) return prev;
          // Restore the page at the position it was removed from, not at
          // the end, so the document's page order comes back exactly as it was.
          const restored = [...prev];
          restored.splice(Math.min(index, restored.length), 0, removed);
          return renumberPages(restored);
        }),
    });
  }

  function insertPage(afterPageId: string | null) {
    if (!pages || pages.length === 0) return;
    // Match the size of the document's own pages, not a hardcoded size, so a
    // blank page inserted into an A4 (or any other size) document doesn't
    // come out a different page size from the rest of the document.
    const reference = pages[0];
    const blankCanvas = document.createElement('canvas');
    blankCanvas.width = reference.rasterWidth;
    blankCanvas.height = reference.rasterHeight;
    const ctx = blankCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, blankCanvas.width, blankCanvas.height);
    }
    const newPage: EditorPage = {
      id: uuid(),
      pageNumber: 0, // corrected immediately below by renumberPages
      widthPt: reference.widthPt,
      heightPt: reference.heightPt,
      rasterWidth: blankCanvas.width,
      rasterHeight: blankCanvas.height,
      baseImage: blankCanvas.toDataURL('image/png'),
      overlays: [],
    };
    setPages((prev) => {
      if (!prev) return prev;
      const insertAt = afterPageId ? prev.findIndex((p) => p.id === afterPageId) + 1 : 0;
      const next = [...prev];
      next.splice(Math.max(0, insertAt), 0, newPage);
      return renumberPages(next);
    });
    setCurrentPageId(newPage.id);
  }

  async function handleExport() {
    if (!pages) return;
    setIsExporting(true);
    setError(null);
    try {
      await exportEditedPdf(pages, filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not export the PDF. Please try again.');
    } finally {
      setIsExporting(false);
    }
  }

  if (!pages) {
    return <UploadPrompt isLoading={isLoading} error={error} inputRef={pdfInputRef} onFile={handlePdfFile} />;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleImagePicked(file);
          e.target.value = '';
        }}
      />
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          padding: '12px 18px',
          backgroundColor: '#fff',
          borderBottom: '1px solid #dde3f5',
          flexWrap: 'wrap',
        }}
      >
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#5b6485' }}>
          File name
          <input
            value={filename}
            onChange={(e) => setFilename(e.target.value)}
            style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #c3cdf0', fontSize: 13 }}
            maxLength={100}
          />
        </label>
        <button type="button" className="pk-btn" onClick={() => pdfInputRef.current?.click()} style={secondaryButtonStyle}>
          Open another PDF
        </button>
        <input
          ref={pdfInputRef}
          type="file"
          accept="application/pdf"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handlePdfFile(file);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          className="pk-btn pk-btn-primary"
          onClick={handleExport}
          disabled={isExporting}
          style={{ ...primaryButtonStyle, marginLeft: 'auto' }}
        >
          <DownloadIcon size={16} />
          {isExporting ? 'Exporting…' : 'Export PDF'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          style={{ backgroundColor: '#fdecee', color: '#b42334', border: '1px solid #f3c4cb', borderRadius: 10, padding: '9px 15px', margin: '10px 16px 0', fontSize: 13 }}
        >
          {error}
        </div>
      )}

      <EditorToolbar
        tool={tool}
        onToolChange={(next) => {
          setTool(next);
          setSelectedOverlayId(null);
        }}
        shapeKind={shapeKind}
        onShapeKindChange={setShapeKind}
        shapeColor={shapeColor}
        onShapeColorChange={setShapeColor}
        selectedOverlay={selectedOverlay}
        onUpdateSelected={(patch) => selectedOverlay && updateOverlay(selectedOverlay.id, patch)}
        onDeleteSelected={() => selectedOverlay && deleteOverlay(selectedOverlay.id)}
        onBringToFront={() => selectedOverlay && reorderOverlay(selectedOverlay.id, 'front')}
        onSendToBack={() => selectedOverlay && reorderOverlay(selectedOverlay.id, 'back')}
        onInsertPage={() => insertPage(currentPageId)}
        canUndo={undoAction !== null}
        onUndo={runUndo}
      />

      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <PageThumbnailList pages={pages} currentPageId={currentPage?.id ?? ''} onSelect={setCurrentPageId} onDelete={deletePage} />
        <div style={{ flex: 1, overflow: 'auto', padding: 32, display: 'flex', justifyContent: 'center', backgroundColor: '#e7ecfb' }}>
          {currentPage && (
            <div style={{ width: '100%', maxWidth: 760 }}>
              <PageCanvasEditor
                page={currentPage}
                tool={tool}
                shapeKind={shapeKind}
                shapeColor={shapeColor}
                selectedOverlayId={selectedOverlayId}
                editingOverlayId={editingOverlayId}
                onSelectOverlay={setSelectedOverlayId}
                onStartEditingText={setEditingOverlayId}
                onStopEditingText={() => setEditingOverlayId(null)}
                onAddTextAt={addTextAt}
                onRequestImageAt={requestImageAt}
                onAddShape={addShape}
                onUpdateOverlay={updateOverlay}
                onDeleteOverlay={deleteOverlay}
                onCommitTextEdit={(id, text) => updateOverlay(id, { text })}
              />
            </div>
          )}
        </div>
      </div>

      <UndoSnackbar action={undoAction} onDismiss={() => setUndoAction(null)} />
    </div>
  );
}

const primaryButtonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '10px 18px',
  borderRadius: 9,
  border: 'none',
  background: 'linear-gradient(135deg, #6d5bff 0%, #097f8f 100%)',
  color: '#fff',
  fontWeight: 700,
  fontSize: 13.5,
  cursor: 'pointer',
  boxShadow: '0 6px 16px rgba(109,91,255,0.28)',
};

const secondaryButtonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '10px 16px',
  borderRadius: 9,
  border: '1px solid #c3cdf0',
  backgroundColor: '#fff',
  color: '#3c4266',
  fontWeight: 600,
  fontSize: 13,
  cursor: 'pointer',
};
