// Renders a shape overlay (rectangle, ellipse, triangle, line, or arrow).
// Shared between the real overlay on the canvas and the live drag preview,
// so both always look identical.
import type { ShapeKind } from '../types/editor';

interface ShapeVisualProps {
  shape: ShapeKind;
  color: string;
  opacity?: number;
  strokeOnly?: boolean;
  width?: number;
  height?: number;
}

export function ShapeVisual({ shape, color, opacity = 1, strokeOnly = false, width = 100, height = 100 }: ShapeVisualProps) {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const outlineStroke = Math.max(2, Math.min(safeW, safeH) * 0.045);

  if (shape === 'rectangle') {
    if (strokeOnly) {
      const half = outlineStroke / 2;
      return (
        <svg width="100%" height="100%" viewBox={`0 0 ${safeW} ${safeH}`} preserveAspectRatio="none" style={{ display: 'block', opacity }}>
          <rect
            x={half}
            y={half}
            width={Math.max(1, safeW - outlineStroke)}
            height={Math.max(1, safeH - outlineStroke)}
            fill="none"
            stroke={color}
            strokeWidth={outlineStroke}
          />
        </svg>
      );
    }
    return <div style={{ width: '100%', height: '100%', backgroundColor: color, opacity }} />;
  }

  if (shape === 'ellipse') {
    if (strokeOnly) {
      const half = outlineStroke / 2;
      return (
        <svg width="100%" height="100%" viewBox={`0 0 ${safeW} ${safeH}`} preserveAspectRatio="none" style={{ display: 'block', opacity }}>
          <ellipse
            cx={safeW / 2}
            cy={safeH / 2}
            rx={Math.max(0.5, safeW / 2 - half)}
            ry={Math.max(0.5, safeH / 2 - half)}
            fill="none"
            stroke={color}
            strokeWidth={outlineStroke}
          />
        </svg>
      );
    }
    return <div style={{ width: '100%', height: '100%', backgroundColor: color, opacity, borderRadius: '50%' }} />;
  }

  if (shape === 'triangle') {
    if (strokeOnly) {
      const pad = outlineStroke;
      const pts = `${safeW / 2},${pad} ${pad},${Math.max(pad, safeH - pad / 2)} ${Math.max(pad, safeW - pad)},${Math.max(pad, safeH - pad / 2)}`;
      return (
        <svg width="100%" height="100%" viewBox={`0 0 ${safeW} ${safeH}`} preserveAspectRatio="none" style={{ display: 'block', opacity }}>
          <polygon points={pts} fill="none" stroke={color} strokeWidth={outlineStroke} strokeLinejoin="round" />
        </svg>
      );
    }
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

  const lineWidth = Math.max(2, Math.min(safeW, safeH) * 0.06);
  const pad = Math.min(lineWidth, Math.min(safeW, safeH) / 4);

  if (shape === 'arrow') {
    const x1 = pad;
    const y1 = pad;
    const x2 = Math.max(x1, safeW - pad);
    const y2 = Math.max(y1, safeH - pad);
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const headLen = Math.max(10, Math.min(44, Math.hypot(x2 - x1, y2 - y1) * 0.25));
    const ax1 = x2 - headLen * Math.cos(angle - Math.PI / 6);
    const ay1 = y2 - headLen * Math.sin(angle - Math.PI / 6);
    const ax2 = x2 - headLen * Math.cos(angle + Math.PI / 6);
    const ay2 = y2 - headLen * Math.sin(angle + Math.PI / 6);
    return (
      <svg width="100%" height="100%" viewBox={`0 0 ${safeW} ${safeH}`} style={{ display: 'block', opacity, overflow: 'visible' }}>
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={lineWidth} strokeLinecap="round" />
        <polyline
          points={`${ax1},${ay1} ${x2},${y2} ${ax2},${ay2}`}
          fill="none"
          stroke={color}
          strokeWidth={lineWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // line — drawn corner-to-corner of the overlay's bounding box.
  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${safeW} ${safeH}`} style={{ display: 'block', opacity }}>
      <line x1={pad} y1={pad} x2={Math.max(pad, safeW - pad)} y2={Math.max(pad, safeH - pad)} stroke={color} strokeWidth={lineWidth} strokeLinecap="round" />
    </svg>
  );
}
