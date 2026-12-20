import React, { useEffect, useState } from 'react';
import { SlidersHorizontal, BarChart2 } from 'lucide-react';
import { TopBar } from './components/layout/TopBar.jsx';
import { LeftPanel } from './components/layout/LeftPanel.jsx';
import { RightPanel } from './components/layout/RightPanel.jsx';
import { BottomTimeline } from './components/layout/BottomTimeline.jsx';
import { MazeCanvas } from './components/maze/MazeCanvas.jsx';
import { SplitView } from './components/maze/SplitView.jsx';
import { PresentationMode } from './components/maze/PresentationMode.jsx';
import { MobileDrawer } from './components/layout/MobileDrawer.jsx';
import { ToastProvider } from './components/ui/Toast.jsx';
import { useSettingsStore } from './store/settingsStore.js';
import { useMobile } from './hooks/useMobile.js';

const fabStyle = {
  width: '44px',
  height: '44px',
  borderRadius: '50%',
  background: 'var(--color-panel)',
  border: '1px solid var(--color-border)',
  color: 'var(--color-text)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  boxShadow: 'var(--shadow-md)',
  flexShrink: 0,
};

function AppInner() {
  const theme = useSettingsStore((s) => s.theme);
  const splitView = useSettingsStore((s) => s.splitView);
  const presentationMode = useSettingsStore((s) => s.presentationMode);

  const isMobile = useMobile();
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Close drawers when switching to desktop
  useEffect(() => {
    if (!isMobile) { setLeftOpen(false); setRightOpen(false); }
  }, [isMobile]);

  return (
    <div
      className="app-layout"
      data-theme={theme}
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        overflow: 'hidden',
        background: 'var(--color-bg)',
        color: 'var(--color-text)',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {!presentationMode && <TopBar />}

      <div
        className="content-area"
        style={{
          display: 'flex',
          flex: 1,
          overflow: 'hidden',
          minHeight: 0,
        }}
      >
        {/* Left panel: inline on desktop, drawer on mobile */}
        {!presentationMode && !isMobile && <LeftPanel />}

        <main
          className="canvas-area"
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            position: 'relative',
            minWidth: 0,
            background: 'var(--color-bg)',
          }}
        >
          {splitView ? <SplitView /> : <MazeCanvas />}

          {/* FAB buttons: open drawers on mobile */}
          {isMobile && !presentationMode && (
            <div
              style={{
                position: 'absolute',
                bottom: '12px',
                left: '12px',
                right: '12px',
                display: 'flex',
                justifyContent: 'space-between',
                pointerEvents: 'none',
                zIndex: 10,
              }}
            >
              <button
                onClick={() => setLeftOpen(true)}
                style={{ ...fabStyle, pointerEvents: 'all' }}
                aria-label="Paramètres labyrinthe"
              >
                <SlidersHorizontal size={18} />
              </button>
              <button
                onClick={() => setRightOpen(true)}
                style={{ ...fabStyle, pointerEvents: 'all' }}
                aria-label="Résultats simulation"
              >
                <BarChart2 size={18} />
              </button>
            </div>
          )}
        </main>

        {/* Right panel: inline on desktop, drawer on mobile */}
        {!presentationMode && !isMobile && <RightPanel />}
      </div>

      <BottomTimeline />

      {/* Mobile drawers */}
      {isMobile && (
        <>
          <MobileDrawer
            isOpen={leftOpen}
            onClose={() => setLeftOpen(false)}
            title="Labyrinthe"
          >
            <LeftPanel />
          </MobileDrawer>

          <MobileDrawer
            isOpen={rightOpen}
            onClose={() => setRightOpen(false)}
            title="Résultats"
          >
            <RightPanel />
          </MobileDrawer>
        </>
      )}

      {presentationMode && <PresentationMode />}
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppInner />
    </ToastProvider>
  );
}
