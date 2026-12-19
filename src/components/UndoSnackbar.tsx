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
        bottom: 24,
        transform: 'translateX(-50%)',
        background: 'linear-gradient(135deg, #1e2340 0%, #3730a3 100%)',
        color: '#eef1fb',
        borderRadius: 8,
        padding: '10px 10px 10px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        boxShadow: '0 6px 20px rgba(0,0,0,0.25)',
        fontSize: 13.5,
        zIndex: 1000,
        maxWidth: 'calc(100vw - 32px)',
      }}
    >
      <span>{action.message}</span>
      <button
        type="button"
        onClick={() => {
          action.undo();
          onDismiss();
        }}
        style={{
          background: 'none',
          border: 'none',
          color: '#5ad1e8',
          fontWeight: 700,
          fontSize: 13.5,
          cursor: 'pointer',
          padding: '6px 10px',
          borderRadius: 6,
        }}
      >
        Undo
      </button>
    </div>
  );
}
