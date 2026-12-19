// Empty-state drop zone shown before any PDF is opened in the editor.
import { useState } from 'react';
import { PdfFileIcon } from './icons';

interface UploadPromptProps {
  isLoading: boolean;
  error: string | null;
  inputRef: React.RefObject<HTMLInputElement>;
  onFile: (file: File) => void;
}

export function UploadPrompt({ isLoading, error, inputRef, onFile }: UploadPromptProps) {
  const [dragOver, setDragOver] = useState(false);

  function openFilePicker() {
    if (isLoading) return;
    inputRef.current?.click();
  }

  return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = '';
        }}
      />
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={(e) => {
          // dragleave also fires when moving over a child element inside the
          // dropzone; only clear the highlight once the pointer has actually
          // left the whole zone, or the border flickers while dragging over
          // the icon/text inside it.
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setDragOver(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const file = e.dataTransfer.files?.[0];
          if (file) onFile(file);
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
        aria-disabled={isLoading}
        aria-label="Drop a PDF here, or activate to choose a file. Up to 40 MB, 60 pages."
        style={{
          border: `1.5px dashed ${dragOver ? '#6d5bff' : '#c3cdf0'}`,
          borderRadius: 10,
          padding: '48px 40px',
          textAlign: 'center',
          cursor: isLoading ? 'default' : 'pointer',
          backgroundColor: dragOver ? '#eef0ff' : '#fff',
          color: '#5b6485',
          maxWidth: 420,
          width: '100%',
        }}
      >
        {isLoading ? (
          <div role="status" style={{ fontWeight: 600, color: '#1e2340' }}>Opening PDF…</div>
        ) : (
          <>
            <PdfFileIcon size={30} style={{ margin: '0 auto 10px', color: '#6d5bff' }} />
            <div style={{ fontWeight: 600, color: '#1e2340', fontSize: 15 }}>Drop a PDF here, or click to open</div>
            <div style={{ fontSize: 12.5, marginTop: 4 }}>Up to 40 MB, 60 pages</div>
          </>
        )}
        {error && (
          <div role="alert" style={{ marginTop: 14, color: '#b42334', fontSize: 13 }}>
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
