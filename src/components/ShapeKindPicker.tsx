// Lets the user pick which shape the shape tool will draw next.
import type { ShapeKind } from '../types/editor';
import { EllipseShapeIcon, LineShapeIcon, RectangleShapeIcon, TriangleShapeIcon } from './icons';

interface ShapeKindPickerProps {
  value: ShapeKind;
  onChange: (shape: ShapeKind) => void;
}

const SHAPE_OPTIONS: { kind: ShapeKind; label: string; Icon: typeof RectangleShapeIcon }[] = [
  { kind: 'rectangle', label: 'Rectangle', Icon: RectangleShapeIcon },
  { kind: 'ellipse', label: 'Ellipse', Icon: EllipseShapeIcon },
  { kind: 'triangle', label: 'Triangle', Icon: TriangleShapeIcon },
  { kind: 'line', label: 'Line', Icon: LineShapeIcon },
];

export function ShapeKindPicker({ value, onChange }: ShapeKindPickerProps) {
  return (
    <div role="group" aria-label="Shape type" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      {SHAPE_OPTIONS.map(({ kind, label, Icon }) => (
        <button
          key={kind}
          type="button"
          className="pk-btn"
          aria-label={label}
          aria-pressed={value === kind}
          title={label}
          onClick={() => onChange(kind)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 30,
            height: 30,
            borderRadius: 7,
            border: value === kind ? '1px solid #6d5bff' : '1px solid #dde3f5',
            backgroundColor: value === kind ? '#eef0ff' : '#fff',
            color: value === kind ? '#5a46e0' : '#3c4266',
            boxShadow: value === kind ? '0 2px 6px rgba(109,91,255,0.18)' : 'none',
            cursor: 'pointer',
          }}
        >
          <Icon size={15} />
        </button>
      ))}
    </div>
  );
}
