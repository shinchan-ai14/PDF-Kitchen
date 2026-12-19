import { useState } from 'react';
import { ImageToPdfTool } from './components/ImageToPdfTool';
import { PdfEditorTool } from './components/PdfEditorTool';
import { SunIcon, MoonIcon } from './components/icons';
import { useTheme } from './context/ThemeContext';

type Tab = 'build' | 'edit';

const TAB_LABELS: Record<Tab, string> = {
  build: 'Image to PDF',
  edit: 'Edit PDF',
};

export const App = () => {
  const { theme, toggleTheme } = useTheme();
  const [tab, setTab] = useState<Tab>('build');
  const isDark = theme === 'dark';

  const bgColor = isDark ? 'var(--pk-bg)' : '#eef1fb';
  const textColor = isDark ? 'var(--pk-text)' : '#1e2340';
  const borderColor = isDark ? 'var(--pk-border)' : '#dde3f5';

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: bgColor,
        color: textColor,
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '18px 24px 0',
          borderBottom: `1px solid ${borderColor}`,
          flexWrap: 'wrap',
        }}
      >
        <img
          src="/favicon.png"
          alt="PDF Kitchen logo"
          width={28}
          height={28}
          style={{ borderRadius: 6, marginBottom: 14, flexShrink: 0 }}
        />
        <h1
          className="pk-title-gradient"
          style={{
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: 21,
            fontWeight: 700,
            margin: '0 0 14px',
            marginLeft: 8,
          }}
        >
          PDF Kitchen
        </h1>
        <nav role="tablist" aria-label="PDF Kitchen tools" style={{ display: 'flex', gap: 4, marginLeft: 'auto', marginBottom: -1 }}>
          <TabButton id="build" label={TAB_LABELS.build} active={tab === 'build'} onClick={() => setTab('build')} />
          <TabButton id="edit" label={TAB_LABELS.edit} active={tab === 'edit'} onClick={() => setTab('edit')} />
        </nav>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          style={{
            padding: '8px 10px',
            border: `1px solid ${borderColor}`,
            borderRadius: 6,
            background: 'none',
            color: textColor,
            cursor: 'pointer',
            fontSize: 14,
          }}
        >
          {isDark ? <SunIcon size={14} /> : <MoonIcon size={14} />}
        </button>
      </header>

      <main
        id={`${tab}-panel`}
        role="tabpanel"
        aria-labelledby={`${tab}-tab`}
        tabIndex={-1}
        style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}
      >
        {tab === 'build' ? <ImageToPdfTool /> : <PdfEditorTool />}
      </main>
    </div>
  );
};

function TabButton({ id, label, active, onClick }: { id: Tab; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      id={`${id}-tab`}
      type="button"
      role="tab"
      aria-selected={active}
      aria-controls={`${id}-panel`}
      onClick={onClick}
      style={{
        padding: '10px 16px',
        border: 'none',
        background: 'none',
        fontSize: 14,
        fontWeight: 600,
        color: active ? '#5a46e0' : '#5b6485',
        borderBottom: active ? '2px solid #6d5bff' : '2px solid transparent',
        cursor: 'pointer',
      }}
    >
      {label}
    </button>
  );
}

export default App;
