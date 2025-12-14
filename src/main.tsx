import { createRoot } from 'react-dom/client'
import './index.css'

// Lazy load the main App to reduce initial bundle size
// This helps with mobile WebView startup performance
const renderApp = async () => {
  const root = document.getElementById("root");
  if (!root) {
    console.error("Root element not found");
    return;
  }

  try {
    // Show loading state while app initializes
    root.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;background:#0a1b12;font-family:system-ui;">
        <div style="width:80px;height:80px;border-radius:50%;background:linear-gradient(135deg,#00b45a,#009447);display:flex;align-items:center;justify-content:center;">
          <span style="font-size:40px;">🌍</span>
        </div>
        <p style="color:#00b45a;margin-top:20px;font-size:14px;">Loading...</p>
      </div>
    `;

    // Dynamic import to reduce initial bundle size
    const { default: App } = await import('./App.tsx');
    createRoot(root).render(<App />);
  } catch (error) {
    console.error("App initialization error:", error);
    root.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;font-family:system-ui;text-align:center;padding:20px;background:#0a1b12;">
        <h1 style="margin-bottom:10px;color:#fff;">Loading Error</h1>
        <p style="color:#888;font-size:14px;">${error instanceof Error ? error.message : 'Unknown error'}</p>
        <button onclick="location.reload()" style="margin-top:20px;padding:12px 24px;border-radius:8px;border:none;background:#00C46A;color:white;font-size:16px;cursor:pointer;">
          Retry
        </button>
      </div>
    `;
  }
};

renderApp();
