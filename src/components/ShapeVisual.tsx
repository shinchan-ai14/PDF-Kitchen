// Renders a shape overlay's fill (rectangle, ellipse, triangle, or line).
// Shared between the real overlay on the canvas and the live drag preview,
// so both always look identical.
import type { ShapeKind } from '../types/editor';

interface ShapeVisualProps {
  shape: ShapeKind;
  color: string;
  opacity?: number;
}

export function ShapeVisual({ shape, color, opacity = 1 }: ShapeVisualProps) {
  if (shape === 'rectangle') {
    return <div style={{ width: '100%', height: '100%', backgroundColor: color, opacity }} />;
  }
  if (shape === 'ellipse') {
    return <div style={{ width: '100%', height: '100%', backgroundColor: color, opacity, borderRadius: '50%' }} />;
  }
  if (shape === 'triangle') {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: color,
          opacity,
          clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
        }}
      />
    );
  }
  // line — drawn corner-to-corner of the overlay's bounding box.
  return (
    <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ display: 'block', opacity }}>
      <line x1={2} y1={2} x2={98} y2={98} stroke={color} strokeWidth={6} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
