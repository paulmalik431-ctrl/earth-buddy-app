import { createRoot } from 'react-dom/client'
import React from 'react'
import './index.css'

// STARTUP PROFILER - Import immediately for accurate timing
import { markStartup } from './lib/startupProfiler';
markStartup('main_tsx_start');

/**
 * PERFORMANCE-OPTIMIZED MAIN ENTRY
 * 
 * Strategy:
 * 1. Show loading screen INSTANTLY (no JS blocking)
 * 2. DEFER OneSignal init until AFTER first paint (was blocking)
 * 3. Load app in background
 * 4. Defer all non-critical work using requestIdleCallback
 * 
 * CRITICAL: OneSignal App ID is configured in Median Dashboard.
 * We only trigger the native SDK registration from web code.
 */

// DO NOT IMPORT ONESIGNAL HERE - IT DELAYS FIRST PAINT
// Moved to deferred init after app renders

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
  markStartup('react_root_created');

  // Show loading state immediately
  root.render(<LoadingScreen />);
  markStartup('loading_screen_rendered');

  try {
    // Dynamic import for code splitting
    const { default: App } = await import('./App.tsx');
    markStartup('app_bundle_loaded');
    
    // Use startTransition for smoother hydration
    React.startTransition(() => {
      root.render(<App />);
      markStartup('app_rendered');
    });

    // ============= DEFERRED NON-CRITICAL WORK =============
    // Run these AFTER app is rendered and interactive
    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(() => {
        markStartup('idle_callback_start');
        
        // DEFER OneSignal init - was blocking startup
        import('./services/oneSignalCore').then(({ initializeOneSignal, isInWrapperApp }) => {
          if (isInWrapperApp()) {
            markStartup('push_init_start');
            initializeOneSignal().then(() => {
              markStartup('push_init_done');
            }).catch(() => {});
          }
        });
        
        // Preload other chunks during idle time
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
