import { useState } from 'react';
import { ImageToPdfTool } from './components/ImageToPdfTool';
import { PdfEditorTool } from './components/PdfEditorTool';
import { MergePdfTool } from './components/MergePdfTool';
import { SunIcon, MoonIcon } from './components/icons';
import { useTheme } from './context/ThemeContext';

type Tab = 'build' | 'edit' | 'merge';

const TAB_LABELS: Record<Tab, string> = {
  build: 'Image to PDF',
  edit: 'Edit PDF',
  merge: 'Merge PDF & Photos',
};

export const App = () => {
  const { theme, toggleTheme } = useTheme();
  const [tab, setTab] = useState<Tab>('build');
  const isDark = theme === 'dark';

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--pk-bg)',
        backgroundImage: 'var(--pk-hero-glow)',
        color: 'var(--pk-text)',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <header
        className="pk-header"
        style={{
          backgroundColor: 'var(--pk-surface-glass)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--pk-border)',
          boxShadow: 'var(--pk-shadow-sm)',
          position: 'sticky',
          top: 0,
          zIndex: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img
            src="/favicon.png"
            alt="PDF Kitchen logo"
            width={32}
            height={32}
            style={{ borderRadius: 9, flexShrink: 0, boxShadow: '0 3px 10px rgba(99,85,255,0.32)' }}
          />
          <div>
            <h1
              style={{
                fontFamily: '"Poppins", "Trebuchet MS", "Segoe UI", sans-serif',
                fontSize: 20,
                fontWeight: 800,
                margin: 0,
                lineHeight: 1.1,
                letterSpacing: '-0.01em',
                color: '#ef2b2b',
              }}
            >
              PDF Kitchen
            </h1>
            <div className="pk-header-subtitle" style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--pk-text-muted)', letterSpacing: '0.02em' }}>
              Your PDFs, Perfectly Served
            </div>
          </div>
        </div>
        <nav
          className="pk-header-nav"
          role="tablist"
          aria-label="PDF Kitchen tools"
        >
          <TabButton id="build" label={TAB_LABELS.build} active={tab === 'build'} onClick={() => setTab('build')} />
          <TabButton id="edit" label={TAB_LABELS.edit} active={tab === 'edit'} onClick={() => setTab('edit')} />
          <TabButton id="merge" label={TAB_LABELS.merge} active={tab === 'merge'} onClick={() => setTab('merge')} />
        </nav>
        <button
          type="button"
          className="pk-btn pk-theme-btn"
          onClick={toggleTheme}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          style={{
            width: 36,
            height: 36,
            border: '1px solid var(--pk-border)',
            borderRadius: 10,
            backgroundColor: 'var(--pk-surface)',
            color: 'var(--pk-text-secondary)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {isDark ? <SunIcon size={16} /> : <MoonIcon size={16} />}
        </button>
      </header>

      <main
        id={`${tab}-panel`}
        role="tabpanel"
        aria-labelledby={`${tab}-tab`}
        tabIndex={-1}
        style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}
      >
        {tab === 'build' ? <ImageToPdfTool /> : tab === 'edit' ? <PdfEditorTool /> : <MergePdfTool />}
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
        padding: '7px 16px',
        border: 'none',
        borderRadius: 8,
        backgroundColor: active ? 'var(--pk-tab-active-bg)' : 'transparent',
        boxShadow: active ? 'var(--pk-tab-active-shadow)' : 'none',
        fontSize: 13,
        fontWeight: 600,
        color: active ? 'var(--pk-primary-text)' : 'var(--pk-text-secondary)',
        cursor: 'pointer',
        transition: 'background-color 140ms ease, box-shadow 140ms ease, color 140ms ease',
      }}
    >
      {label}
    </button>
  );
}

export default App;
