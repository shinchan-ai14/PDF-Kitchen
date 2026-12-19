// A small bottom snackbar that offers Undo for a reversible action, instead
// of a confirmation dialog before the action happens.
import { useEffect } from 'react';
import { CloseIcon } from './icons';

export interface UndoAction {
  message: string;
  undo: () => void;
}

interface UndoSnackbarProps {
  action: UndoAction | null;
  onDismiss: () => void;
  durationMs?: number;
}

export function UndoSnackbar({ action, onDismiss, durationMs = 6000 }: UndoSnackbarProps) {
  useEffect(() => {
    if (!action) return undefined;
    const timer = window.setTimeout(onDismiss, durationMs);
    return () => window.clearTimeout(timer);
  }, [action, durationMs, onDismiss]);

  if (!action) return null;

  return (
    <div
      role="status"
      className="pk-snackbar"
      style={{
        position: 'fixed',
        left: '50%',
        transform: 'translateX(-50%)',
        animation: 'pk-snackbar-in 200ms ease',
        background: 'var(--pk-snackbar-bg)',
        color: 'var(--pk-snackbar-text)',
        border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: 12,
        padding: '9px 10px 9px 18px',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        boxShadow: '0 12px 32px rgba(10,12,30,0.42)',
        fontSize: 13.5,
        fontWeight: 500,
        zIndex: 1000,
        maxWidth: 'calc(100vw - 32px)',
      }}
    >
      <span>{action.message}</span>
      <button
        type="button"
        className="pk-btn"
        onClick={() => {
          action.undo();
          onDismiss();
        }}
        style={{
          background: 'rgba(255,255,255,0.12)',
          border: 'none',
          color: '#63ddf2',
          fontWeight: 700,
          fontSize: 13,
          cursor: 'pointer',
          padding: '6px 12px',
          borderRadius: 8,
        }}
      >
        Undo
      </button>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={onDismiss}
        style={{
          background: 'transparent',
          border: 'none',
          color: 'rgba(238,241,251,0.7)',
          cursor: 'pointer',
          padding: 4,
          borderRadius: 6,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CloseIcon size={13} />
      </button>
    </div>
  );
}
