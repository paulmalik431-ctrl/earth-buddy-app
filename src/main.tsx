import { createRoot } from 'react-dom/client'
import React from 'react'
import './index.css'

/**
 * SEAMLESS APP ENTRY - No visible loading states
 * Just render the app shell immediately
 */

// Error component - only shown on critical failure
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

// ============= APP RENDER =============
const renderApp = async () => {
  const rootElement = document.getElementById("root");
  if (!rootElement) {
    console.error("Root element not found");
    return;
  }

  const root = createRoot(rootElement);

  try {
    // Load and render app immediately - no loading screen
    const { default: App } = await import('./App.tsx');
    
    React.startTransition(() => {
      root.render(<App />);
    });

    // Deferred non-critical work
    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(() => {
        // OneSignal init
        import('./services/oneSignalCore').then(({ initializeOneSignal, isInWrapperApp }) => {
          if (isInWrapperApp()) {
            initializeOneSignal().catch(() => {});
          }
        });
        
        // Preload other chunks
        import('./pages/Wallet');
        import('./pages/Profile');
      }, { timeout: 3000 });
    }
  } catch (error) {
    console.error("App initialization error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    root.render(<ErrorScreen message={errorMessage} />);
  }
};

renderApp();
