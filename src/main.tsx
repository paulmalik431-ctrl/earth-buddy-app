import { createRoot } from 'react-dom/client'
import React from 'react'
import './index.css'

/**
 * PERFORMANCE-OPTIMIZED MAIN ENTRY
 * 
 * Strategy:
 * 1. Show loading screen INSTANTLY (no JS blocking)
 * 2. Initialize OneSignal IMMEDIATELY (before React) for push registration
 * 3. Load app in background
 * 4. Defer all non-critical work
 */

// ============= IMMEDIATE ONESIGNAL REGISTRATION =============
// This runs BEFORE React mounts - ensures push token is registered early
// Even if the app closes, the token is already with OneSignal
const initOneSignalEarly = () => {
  // Only in wrapper app
  if (typeof navigator === 'undefined') return;
  const ua = (navigator.userAgent || '').toLowerCase();
  const isInWrapper = ua.includes('median') || ua.includes('gonative');
  if (!isInWrapper) return;

  // Check if already initialized this session
  const initKey = 'onesignal_early_init';
  if (sessionStorage.getItem(initKey)) return;
  sessionStorage.setItem(initKey, 'true');

  // Wait for Median bridge to be available
  const tryRegister = (attempts = 0) => {
    const median = (window as any).median;
    if (median?.onesignal?.register) {
      console.log('[OneSignal] Early registration triggered');
      median.onesignal.register();
      return;
    }
    // Retry up to 3 times with increasing delay
    if (attempts < 3) {
      setTimeout(() => tryRegister(attempts + 1), 500 * (attempts + 1));
    }
  };

  // Start trying immediately
  if (document.readyState === 'complete') {
    setTimeout(tryRegister, 100);
  } else {
    window.addEventListener('load', () => setTimeout(tryRegister, 100), { once: true });
  }
};

// Run OneSignal init immediately - non-blocking
initOneSignalEarly();

// ============= MINIMAL LOADING SCREEN =============
// Pure CSS animation - no JS overhead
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
      justifyContent: 'center',
      animation: 'pulse 1.5s ease-in-out infinite'
    }}>
      <span style={{ fontSize: 40 }}>🌍</span>
    </div>
    <p style={{ color: '#00b45a', marginTop: 20, fontSize: 14 }}>Loading...</p>
    <style>{`
      @keyframes pulse {
        0%, 100% { transform: scale(1); opacity: 1; }
        50% { transform: scale(1.05); opacity: 0.8; }
      }
    `}</style>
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

// ============= APP RENDER =============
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
    
    // Use startTransition for smoother hydration
    React.startTransition(() => {
      root.render(<App />);
    });

    // ============= DEFERRED NON-CRITICAL WORK =============
    // Run these AFTER app is rendered and interactive
    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(() => {
        // Preload other chunks during idle time
        import('./pages/Wallet');
        import('./pages/Profile');
      }, { timeout: 5000 });
    }
  } catch (error) {
    console.error("App initialization error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    root.render(<ErrorScreen message={errorMessage} />);
  }
};

renderApp();
