// Empty-state drop zone shown before any PDF is opened in the editor.
import { useState } from 'react';
import { PdfFileIcon } from './icons';

interface UploadPromptProps {
  isLoading: boolean;
  error: string | null;
  inputRef: React.RefObject<HTMLInputElement>;
  onFile: (file: File) => void;
}

const FEATURES = ['Runs locally in your browser', 'Text, photos & shapes', 'Multi-step Undo'];

export function UploadPrompt({ isLoading, error, inputRef, onFile }: UploadPromptProps) {
  const [dragOver, setDragOver] = useState(false);

  function openFilePicker() {
    if (isLoading) return;
    inputRef.current?.click();
  }

  return (
    <div className="pk-upload-wrap" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 24px' }}>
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
        className={isLoading ? 'pk-upload-card' : 'pk-upload-card pk-dropzone'}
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
          border: `2px dashed ${dragOver ? 'var(--pk-primary)' : 'var(--pk-border-hover)'}`,
          borderRadius: 20,
          padding: '54px 42px',
          textAlign: 'center',
          cursor: isLoading ? 'default' : 'pointer',
          backgroundColor: dragOver ? 'var(--pk-primary-soft)' : 'var(--pk-surface)',
          color: 'var(--pk-text-secondary)',
          maxWidth: 480,
          width: '100%',
          boxShadow: dragOver ? '0 16px 36px var(--pk-accent-ring)' : 'var(--pk-shadow-md)',
          transition: 'background-color 160ms ease, border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease',
          transform: dragOver ? 'scale(1.015)' : 'scale(1)',
        }}
      >
        {isLoading ? (
          <div role="status" style={{ padding: '12px 0' }}>
            <div className="pk-spinner" aria-hidden="true" />
            <div style={{ fontWeight: 700, color: 'var(--pk-text)', fontSize: 16 }}>Opening PDF…</div>
            <div style={{ fontSize: 12.5, color: 'var(--pk-text-muted)', marginTop: 4 }}>Rendering pages locally in your browser</div>
          </div>
        ) : (
          <>
            <div
              aria-hidden="true"
              style={{
                width: 68,
                height: 68,
                borderRadius: 18,
                background: 'var(--pk-icon-tile-bg)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 18px',
                boxShadow: 'inset 0 0 0 1px var(--pk-border)',
              }}
            >
              <PdfFileIcon size={30} style={{ color: 'var(--pk-primary)' }} />
            </div>
            <div style={{ fontWeight: 700, color: 'var(--pk-text)', fontSize: 18, letterSpacing: '-0.01em' }}>
              Drop a PDF here, or click to open
            </div>
            <div style={{ fontSize: 13.5, marginTop: 6, color: 'var(--pk-text-secondary)' }}>
              Up to 40 MB &middot; 60 pages
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 22 }}>
              {FEATURES.map((label) => (
                <span
                  key={label}
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    padding: '5px 10px',
                    borderRadius: 999,
                    backgroundColor: 'var(--pk-pill-bg)',
                    color: 'var(--pk-pill-text)',
                    border: '1px solid var(--pk-divider)',
                  }}
                >
                  {label}
                </span>
              ))}
            </div>
          </>
        )}
        {error && (
          <div
            role="alert"
            style={{
              marginTop: 18,
              padding: '9px 12px',
              borderRadius: 10,
              backgroundColor: 'var(--pk-error-bg)',
              border: '1px solid var(--pk-error-border)',
              color: 'var(--pk-error-text)',
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
