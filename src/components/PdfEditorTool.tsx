// "Edit PDF" tool: open a PDF, add/edit text, add photos, and add shapes
// (including covering unwanted content), then export a flattened, edited PDF.
import { useEffect, useRef, useState } from 'react';
import { v4 as uuid } from 'uuid';
import { exportEditedPdf } from '../lib/exportPdf';
import { loadPdfAsPages, PdfLoadError } from '../lib/pdfjsSetup';
import type { EditorPage, Overlay, OverlayPatch, PageRect, ShapeKind, TextOverlay, ToolId } from '../types/editor';
import { EditorToolbar } from './EditorToolbar';
import {
  DEFAULT_TEXT_CONTENT,
  DEFAULT_TEXT_FONT_SIZE,
  PageCanvasEditor,
} from './PageCanvasEditor';
import { measureTextBox } from '../lib/measureText';
import { PageThumbnailList } from './PageThumbnailList';
import { DownloadIcon } from './icons';
import { UndoSnackbar } from './UndoSnackbar';
import { UploadPrompt } from './UploadPrompt';

const MAX_HISTORY = 50;

interface HistorySnapshot {
  pages: EditorPage[];
  currentPageId: string | null;
}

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
  const [history, setHistory] = useState<HistorySnapshot[]>([]);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const loadRequestIdRef = useRef(0);
  const [pendingImagePoint, setPendingImagePoint] = useState<{ x: number; y: number } | null>(null);

  const pagesRef = useRef(pages);
  pagesRef.current = pages;
  const currentPageIdRef = useRef(currentPageId);
  currentPageIdRef.current = currentPageId;
  const historyRef = useRef(history);
  historyRef.current = history;

  function recordHistory() {
    const snapshotPages = pagesRef.current;
    if (!snapshotPages) return;
    const snap: HistorySnapshot = {
      pages: snapshotPages,
      currentPageId: currentPageIdRef.current,
    };
    setHistory((prev) => [...prev.slice(-(MAX_HISTORY - 1)), snap]);
  }

  function runUndo() {
    const stack = historyRef.current;
    if (stack.length === 0) return;
    const previous = stack[stack.length - 1];
    setHistory(stack.slice(0, -1));
    setPages(previous.pages);
    setCurrentPageId(previous.currentPageId);
    setSelectedOverlayId(null);
    setEditingOverlayId(null);
    setSnackbarMessage(null);
  }

  const runUndoRef = useRef(runUndo);
  runUndoRef.current = runUndo;

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
          return;
        }
        e.preventDefault();
        runUndoRef.current();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
      setEditingOverlayId(null);
      setHistory([]);
      setSnackbarMessage(null);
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
    recordHistory();
    const measured = measureTextBox(DEFAULT_TEXT_CONTENT, DEFAULT_TEXT_FONT_SIZE, 'normal', currentPage.rasterWidth);
    const width = Math.min(measured.width, currentPage.rasterWidth);
    const height = Math.min(measured.height, currentPage.rasterHeight);
    const overlay: TextOverlay = {
      id: uuid(),
      type: 'text',
      x: Math.min(Math.max(0, x), Math.max(0, currentPage.rasterWidth - width)),
      y: Math.min(Math.max(0, y), Math.max(0, currentPage.rasterHeight - height)),
      width,
      height,
      text: DEFAULT_TEXT_CONTENT,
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
        recordHistory();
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
    recordHistory();
    const overlay: Overlay = { id: uuid(), type: 'shape', shape: shapeKind, color: shapeColor, ...rect };
    updateOverlays(currentPage.id, (overlays) => [...overlays, overlay]);
    setTool('select');
    setSelectedOverlayId(overlay.id);
  }

  function updateOverlay(id: string, patch: OverlayPatch, options?: { skipHistory?: boolean }) {
    if (!currentPage) return;
    if (!options?.skipHistory) recordHistory();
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

  function handleCommitTextEdit(id: string, text: string) {
    if (!currentPage) return;
    const existing = currentPage.overlays.find((o) => o.id === id);
    if (!existing || existing.type !== 'text') return;
    const maxWidth = Math.max(16, currentPage.rasterWidth - existing.x);
    const size = measureTextBox(text, existing.fontSize, existing.fontWeight, maxWidth);
    if (existing.text === text) {
      if (existing.width !== size.width || existing.height !== size.height) {
        updateOverlay(id, { width: size.width, height: size.height }, { skipHistory: true });
      }
      return;
    }
    updateOverlay(id, { text, width: size.width, height: size.height });
  }

  function deleteOverlay(id: string) {
    if (!currentPage) return;
    const pageId = currentPage.id;
    const removed = currentPage.overlays.find((o) => o.id === id);
    if (!removed) return;
    recordHistory();
    updateOverlays(pageId, (overlays) => overlays.filter((o) => o.id !== id));
    setSelectedOverlayId(null);
    setEditingOverlayId(null);
    setSnackbarMessage('Element removed');
  }

  function reorderOverlay(id: string, direction: 'front' | 'back') {
    if (!currentPage) return;
    const index = currentPage.overlays.findIndex((o) => o.id === id);
    if (index === -1) return;
    if (direction === 'front' && index === currentPage.overlays.length - 1) return;
    if (direction === 'back' && index === 0) return;
    recordHistory();
    updateOverlays(currentPage.id, (overlays) => {
      const idx = overlays.findIndex((o) => o.id === id);
      if (idx === -1) return overlays;
      const next = [...overlays];
      const [item] = next.splice(idx, 1);
      if (direction === 'front') next.push(item);
      else next.unshift(item);
      return next;
    });
  }

  function deletePage(pageId: string) {
    if (!pages || pages.length <= 1) return;
    const index = pages.findIndex((p) => p.id === pageId);
    if (index === -1) return;
    recordHistory();
    const removed = pages[index];
    const next = renumberPages(pages.filter((p) => p.id !== pageId));
    setPages(next);
    if (currentPageId === pageId) {
      const fallback = next[Math.min(index, next.length - 1)];
      if (fallback) setCurrentPageId(fallback.id);
    }
    setSnackbarMessage(`Removed page ${removed.pageNumber}`);
  }

  function insertPage(afterPageId: string | null) {
    if (!pages || pages.length === 0) return;
    recordHistory();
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
          gap: 14,
          padding: '10px 18px',
          backgroundColor: 'var(--pk-surface)',
          borderBottom: '1px solid var(--pk-border)',
          flexWrap: 'wrap',
        }}
      >
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: 'var(--pk-text-secondary)' }}>
          File name
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <input
              className="pk-input"
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              style={{
                padding: '8px 11px',
                borderRadius: '8px 0 0 8px',
                border: '1px solid var(--pk-input-border)',
                borderRight: 'none',
                backgroundColor: 'var(--pk-input-bg)',
                color: 'var(--pk-input-text)',
                fontSize: 13,
                minWidth: 180,
              }}
              maxLength={100}
            />
            <span
              style={{
                padding: '8px 10px',
                borderRadius: '0 8px 8px 0',
                border: '1px solid var(--pk-input-border)',
                backgroundColor: 'var(--pk-surface-subtle)',
                color: 'var(--pk-text-muted)',
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              .pdf
            </span>
          </div>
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
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--pk-text-muted)', marginLeft: 'auto' }}>
          Page {currentPage?.pageNumber ?? 1} of {pages.length}
        </span>
        <button
          type="button"
          className="pk-btn pk-btn-primary"
          onClick={handleExport}
          disabled={isExporting}
          style={primaryButtonStyle}
        >
          <DownloadIcon size={16} />
          {isExporting ? 'Exporting…' : 'Export PDF'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            backgroundColor: 'var(--pk-error-bg)',
            color: 'var(--pk-error-text)',
            border: '1px solid var(--pk-error-border)',
            borderRadius: 10,
            padding: '10px 15px',
            margin: '10px 16px 0',
            fontSize: 13,
          }}
        >
          {error}
        </div>
      )}

      <EditorToolbar
        tool={tool}
        onToolChange={(next) => {
          setTool(next);
          setSelectedOverlayId(null);
          setEditingOverlayId(null);
        }}
        shapeKind={shapeKind}
        onShapeKindChange={setShapeKind}
        shapeColor={shapeColor}
        onShapeColorChange={setShapeColor}
        selectedOverlay={selectedOverlay}
        onUpdateSelected={(patch) => {
          if (!selectedOverlay || !currentPage) return;
          if (selectedOverlay.type === 'text' && (patch.fontSize !== undefined || patch.fontWeight !== undefined)) {
            const nextFontSize = patch.fontSize ?? selectedOverlay.fontSize;
            const nextFontWeight = patch.fontWeight ?? selectedOverlay.fontWeight;
            const maxWidth = Math.max(16, currentPage.rasterWidth - selectedOverlay.x);
            const size = measureTextBox(selectedOverlay.text, nextFontSize, nextFontWeight, maxWidth);
            updateOverlay(selectedOverlay.id, { ...patch, width: size.width, height: size.height });
            return;
          }
          updateOverlay(selectedOverlay.id, patch);
        }}
        onDeleteSelected={() => selectedOverlay && deleteOverlay(selectedOverlay.id)}
        onBringToFront={() => selectedOverlay && reorderOverlay(selectedOverlay.id, 'front')}
        onSendToBack={() => selectedOverlay && reorderOverlay(selectedOverlay.id, 'back')}
        onInsertPage={() => insertPage(currentPageId)}
        canUndo={history.length > 0}
        onUndo={runUndo}
      />

      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <PageThumbnailList pages={pages} currentPageId={currentPage?.id ?? ''} onSelect={setCurrentPageId} onDelete={deletePage} />
        <div className="pk-canvas-bg" style={{ flex: 1, overflow: 'auto', padding: '32px 24px', display: 'flex', justifyContent: 'center' }}>
          {currentPage && (
            <div style={{ width: '100%', maxWidth: 780 }}>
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
                onRecordHistory={recordHistory}
                onDeleteOverlay={deleteOverlay}
                onCommitTextEdit={handleCommitTextEdit}
              />
            </div>
          )}
        </div>
      </div>

      <UndoSnackbar
        action={snackbarMessage ? { message: snackbarMessage, undo: () => runUndoRef.current() } : null}
        onDismiss={() => setSnackbarMessage(null)}
      />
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
  background: 'var(--pk-primary-gradient)',
  color: '#fff',
  fontWeight: 700,
  fontSize: 13.5,
  cursor: 'pointer',
  boxShadow: '0 6px 18px rgba(99,85,255,0.28)',
};

const secondaryButtonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '9px 15px',
  borderRadius: 9,
  border: '1px solid var(--pk-border)',
  backgroundColor: 'var(--pk-surface)',
  color: 'var(--pk-text)',
  fontWeight: 600,
  fontSize: 13,
  cursor: 'pointer',
};
