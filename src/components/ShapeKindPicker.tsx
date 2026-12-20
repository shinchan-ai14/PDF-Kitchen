// Lets the user pick which shape the shape tool will draw next.
import type { ShapeKind } from '../types/editor';
import { ArrowShapeIcon, EllipseShapeIcon, LineShapeIcon, RectangleShapeIcon, TriangleShapeIcon } from './icons';

interface ShapeKindPickerProps {
  value: ShapeKind;
  onChange: (shape: ShapeKind) => void;
}

const SHAPE_OPTIONS: { kind: ShapeKind; label: string; Icon: typeof RectangleShapeIcon }[] = [
  { kind: 'rectangle', label: 'Rectangle', Icon: RectangleShapeIcon },
  { kind: 'ellipse', label: 'Ellipse', Icon: EllipseShapeIcon },
  { kind: 'triangle', label: 'Triangle', Icon: TriangleShapeIcon },
  { kind: 'line', label: 'Line', Icon: LineShapeIcon },
  { kind: 'arrow', label: 'Arrow', Icon: ArrowShapeIcon },
];

export function ShapeKindPicker({ value, onChange }: ShapeKindPickerProps) {
  return (
    <div role="group" aria-label="Shape type" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      {SHAPE_OPTIONS.map(({ kind, label, Icon }) => {
        const active = value === kind;
        return (
          <button
            key={kind}
            type="button"
            className="pk-btn pk-shape-btn"
            aria-label={label}
            aria-pressed={active}
            title={label}
            onClick={() => onChange(kind)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 31,
              height: 31,
              borderRadius: 8,
              border: active ? '1px solid var(--pk-primary)' : '1px solid var(--pk-border)',
              backgroundColor: active ? 'var(--pk-primary-soft)' : 'var(--pk-surface)',
              color: active ? 'var(--pk-primary-text)' : 'var(--pk-text-secondary)',
              boxShadow: active ? '0 2px 8px var(--pk-accent-ring)' : 'none',
              cursor: 'pointer',
            }}
          >
            <Icon size={15} />
          </button>
        );
      })}
    </div>
  );
}
