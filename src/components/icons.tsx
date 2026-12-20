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

export function RedoIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path
        d="M17 9h3V6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.5 9.5A8 8 0 1012 20"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DrawIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path
        d="M4 20l4.2-.8L19.1 8.3a1.8 1.8 0 000-2.5l-.9-.9a1.8 1.8 0 00-2.5 0L4.8 15.8 4 20z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M13.5 6.8l3.7 3.7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function HighlighterIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path
        d="M15.5 4.5l4 4L10 18l-5.5 1.5L6 14l9.5-9.5z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M4 21h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

export function ArrowShapeIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path d="M4 20L19 5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M11 5h8v8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function DuplicateIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="1.7" />
      <path d="M15.5 8.5V6a1.5 1.5 0 00-1.5-1.5H6A1.5 1.5 0 004.5 6v8A1.5 1.5 0 006 15.5h2.5" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

export function RotateRightIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path d="M20 12a8 8 0 11-2.34-5.66L20 8.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 4v4.5h-4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function DuplicatePageIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <rect x="8.5" y="5.5" width="11" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M15.5 5.5V4.5A1.5 1.5 0 0014 3H6a1.5 1.5 0 00-1.5 1.5v12A1.5 1.5 0 006 18h2.5" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function ClearIcon({ size = 16, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" style={{ ...base(size), ...style }} aria-hidden="true">
      <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v5M14 11v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
