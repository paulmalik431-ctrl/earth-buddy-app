import { createRoot } from 'react-dom/client'
import React from 'react'
import './index.css'

// Preload critical chunks during idle time
const preloadCriticalChunks = () => {
  if ('requestIdleCallback' in window) {
    (window as any).requestIdleCallback(() => {
      // Preload main app chunk
      import('./App.tsx');
    });
  }
};

// Start preloading immediately
preloadCriticalChunks();

// Minimal loading state - rendered inline in HTML would be even faster
// but this is a good fallback
const LoadingScreen = () => (
  <div style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: '#0a1b12',
    fontFamily: 'system-ui'
  }}>
    <div style={{
      width: 80,
      height: 80,
      borderRadius: '50%',
      background: 'linear-gradient(135deg,#00b45a,#009447)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }}>
      <span style={{ fontSize: 40 }}>🌍</span>
    </div>
    <p style={{ color: '#00b45a', marginTop: 20, fontSize: 14 }}>Loading...</p>
  </div>
);

// Error component
const ErrorScreen = ({ message }: { message: string }) => (
  <div style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    fontFamily: 'system-ui',
    textAlign: 'center',
    padding: 20,
    background: '#0a1b12'
  }}>
    <h1 style={{ marginBottom: 10, color: '#fff' }}>Loading Error</h1>
    <p style={{ color: '#888', fontSize: 14 }}>{message}</p>
    <button
      onClick={() => location.reload()}
      style={{
        marginTop: 20,
        padding: '12px 24px',
        borderRadius: 8,
        border: 'none',
        background: '#00C46A',
        color: 'white',
        fontSize: 16,
        cursor: 'pointer'
      }}
    >
      Retry
    </button>
  </div>
);

// Render app with concurrent features
const renderApp = async () => {
  const rootElement = document.getElementById("root");
  if (!rootElement) {
    console.error("Root element not found");
    return;
  }

  const root = createRoot(rootElement);

  // Show loading state immediately
  root.render(<LoadingScreen />);

  try {
    // Dynamic import for code splitting
    const { default: App } = await import('./App.tsx');
    
    // Use startTransition for smoother hydration (React 18+)
    React.startTransition(() => {
      root.render(<App />);
    });
  } catch (error) {
    console.error("App initialization error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    root.render(<ErrorScreen message={errorMessage} />);
  }
};

renderApp();
