// A row of color swatches plus a custom color picker, shared by the text
// and shape tools so both offer the same wide set of colors.
import { COLOR_PALETTE } from '../lib/palette';

interface ColorSwatchRowProps {
  color: string;
  onChange: (color: string) => void;
  label?: string;
}

export function ColorSwatchRow({ color, onChange, label }: ColorSwatchRowProps) {
  return (
    <div role="group" aria-label={label || 'Color'} style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
      {label && (
        <span aria-hidden="true" style={{ fontSize: 12, fontWeight: 600, color: 'var(--pk-text-secondary)', marginRight: 2 }}>
          {label}
        </span>
      )}
      {COLOR_PALETTE.map((swatch) => (
        <ColorSwatch key={swatch} color={swatch} active={swatch.toLowerCase() === color.toLowerCase()} onClick={() => onChange(swatch)} />
      ))}
      <input
        type="color"
        className="pk-color-input"
        aria-label="Custom color"
        title="Custom color"
        value={color}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: 24,
          height: 24,
          padding: 0,
          border: '1px solid var(--pk-border-hover)',
          borderRadius: '50%',
          background: 'none',
          cursor: 'pointer',
        }}
      />
    </div>
  );
}

function ColorSwatch({ color, active, onClick }: { color: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="pk-btn pk-color-swatch"
      aria-label={`Use ${color}`}
      aria-pressed={active}
      onClick={onClick}
      style={{
        width: 21,
        height: 21,
        borderRadius: '50%',
        backgroundColor: color,
        border: active ? '2px solid var(--pk-primary)' : '1px solid var(--pk-border-hover)',
        boxShadow: active ? '0 0 0 2px var(--pk-primary-soft)' : 'none',
        cursor: 'pointer',
        padding: 0,
        flexShrink: 0,
      }}
    />
  );
}
