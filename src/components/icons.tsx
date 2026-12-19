// Small inline SVG icons (no icon library / emoji is used anywhere in this app).
import type { CSSProperties } from 'react';

interface IconProps {
  size?: number;
  style?: CSSProperties;
}

const base = (size: number): CSSProperties => ({ display: 'block', flexShrink: 0, width: size, height: size });

export function SelectIcon({ size = 18, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path d="M6 3l12 7-5 1.5L15.5 18 12.5 19 10 12.5 6 15V3z" fill="currentColor" />
    </svg>
  );
}

export function TextToolIcon({ size = 18, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path d="M4 5h16M12 5v14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function ImageToolIcon({ size = 18, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="8.5" cy="9.5" r="1.6" fill="currentColor" />
      <path d="M4.5 16.5l5-4.5 3.5 3 2.5-2.5 4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EraserIcon({ size = 18, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path
        d="M9.5 19H19M7 15.5l6.5-6.5a1.5 1.5 0 012.1 0l3 3a1.5 1.5 0 010 2.1L13 19H9l-3.5-3.5a1.5 1.5 0 010-2.1L7 11.9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TrashIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path
        d="M5 7h14M9.5 7V5a1 1 0 011-1h3a1 1 0 011 1v2M7.5 7l.7 12a1.5 1.5 0 001.5 1.4h4.6a1.5 1.5 0 001.5-1.4l.7-12"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function UploadIcon({ size = 22, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path
        d="M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5M5 16v2.5A1.5 1.5 0 006.5 20h11a1.5 1.5 0 001.5-1.5V16"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DownloadIcon({ size = 18, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path
        d="M12 4v11m0 0l-4-4m4 4l4-4M5 18.5v1A1.5 1.5 0 006.5 21h11a1.5 1.5 0 001.5-1.5v-1"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ArrowUpIcon({ size = 14, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path d="M12 19V6M6 11l6-6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ArrowDownIcon({ size = 14, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path d="M12 5v13M6 13l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CloseIcon({ size = 14, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function LayerFrontIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <rect x="4" y="4" width="11" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
      <rect x="9" y="9" width="11" height="11" rx="1.5" fill="currentColor" />
    </svg>
  );
}

export function LayerBackIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
      <rect x="4" y="4" width="11" height="11" rx="1.5" fill="currentColor" />
    </svg>
  );
}

export function SunIcon({ size = 18, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M17.66 6.34l-1.41-1.41" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function MoonIcon({ size = 18, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function PdfFileIcon({ size = 22, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path
        d="M6.5 2.5h8l4 4v13a1.5 1.5 0 01-1.5 1.5h-10A1.5 1.5 0 015.5 19.5v-15A1.5 1.5 0 016.5 2.5z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M14 2.5v4h4.5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export function ShapesIcon({ size = 18, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <rect x="3" y="3" width="7.5" height="7.5" rx="1" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="17.5" cy="6.5" r="3.7" stroke="currentColor" strokeWidth="1.6" />
      <path d="M4.5 21l5-9.5 5 9.5z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

export function RectangleShapeIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function EllipseShapeIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <ellipse cx="12" cy="12" rx="8.5" ry="6.5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function TriangleShapeIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path d="M12 4.5l8 15h-16z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function LineShapeIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path d="M4 20L20 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function InsertPageIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path
        d="M6.5 2.5h8l4 4v13a1.5 1.5 0 01-1.5 1.5h-10A1.5 1.5 0 015.5 19.5v-15A1.5 1.5 0 016.5 2.5z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M14 2.5v4h4.5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M9 13h6M12 10v6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function UndoIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path
        d="M7 9H4V6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 9.5A8 8 0 1112 20"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
