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
  const surfaceColor = isDark ? 'var(--pk-surface)' : '#ffffff';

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
          padding: '16px 24px',
          backgroundColor: surfaceColor,
          borderBottom: `1px solid ${borderColor}`,
          boxShadow: isDark ? '0 2px 10px rgba(0,0,0,0.35)' : '0 2px 10px rgba(30,35,64,0.05)',
          flexWrap: 'wrap',
          position: 'sticky',
          top: 0,
          zIndex: 10,
        }}
      >
        <img
          src="/favicon.png"
          alt="PDF Kitchen logo"
          width={30}
          height={30}
          style={{ borderRadius: 8, flexShrink: 0, boxShadow: '0 2px 8px rgba(109,91,255,0.35)' }}
        />
        <h1
          className="pk-title-gradient"
          style={{
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: 21,
            fontWeight: 700,
            margin: 0,
            marginLeft: 10,
          }}
        >
          PDF Kitchen
        </h1>
        <nav
          role="tablist"
          aria-label="PDF Kitchen tools"
          style={{
            display: 'flex',
            gap: 2,
            marginLeft: 'auto',
            backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#f3f3ff',
            padding: 4,
            borderRadius: 10,
          }}
        >
          <TabButton id="build" label={TAB_LABELS.build} active={tab === 'build'} onClick={() => setTab('build')} />
          <TabButton id="edit" label={TAB_LABELS.edit} active={tab === 'edit'} onClick={() => setTab('edit')} />
        </nav>
        <button
          type="button"
          className="pk-btn"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          style={{
            padding: '8px 10px',
            border: `1px solid ${borderColor}`,
            borderRadius: 8,
            background: 'none',
            color: textColor,
            cursor: 'pointer',
            fontSize: 14,
            display: 'flex',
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
        padding: '8px 16px',
        border: 'none',
        borderRadius: 7,
        backgroundColor: active ? '#ffffff' : 'transparent',
        boxShadow: active ? '0 2px 6px rgba(30,35,64,0.12)' : 'none',
        fontSize: 13.5,
        fontWeight: 600,
        color: active ? '#5a46e0' : '#5b6485',
        cursor: 'pointer',
        transition: 'background-color 140ms ease, box-shadow 140ms ease, color 140ms ease',
      }}
    >
      {label}
    </button>
  );
}

export default App;
