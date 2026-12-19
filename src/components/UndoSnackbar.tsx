// A small bottom snackbar that offers Undo for a reversible action, instead
// of a confirmation dialog before the action happens.
import { useEffect } from 'react';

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
      style={{
        position: 'fixed',
        left: '50%',
        bottom: 26,
        transform: 'translateX(-50%)',
        animation: 'pk-snackbar-in 200ms ease',
        background: 'linear-gradient(135deg, #1e2340 0%, #3730a3 100%)',
        color: '#eef1fb',
        borderRadius: 10,
        padding: '11px 11px 11px 18px',
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        boxShadow: '0 10px 28px rgba(16,18,40,0.4)',
        fontSize: 13.5,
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
          background: 'rgba(255,255,255,0.08)',
          border: 'none',
          color: '#5ad1e8',
          fontWeight: 700,
          fontSize: 13.5,
          cursor: 'pointer',
          padding: '7px 12px',
          borderRadius: 7,
        }}
      >
        Undo
      </button>
    </div>
  );
}
