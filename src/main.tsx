import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// Safe initialization with error handling for Median.co native wrapper
try {
  const root = document.getElementById("root");
  if (root) {
    createRoot(root).render(<App />);
  } else {
    console.error("Root element not found");
  }
} catch (error) {
  console.error("App initialization error:", error);
  // Show fallback UI if React fails to initialize
  const root = document.getElementById("root");
  if (root) {
    root.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;font-family:system-ui;text-align:center;padding:20px;">
        <h1 style="margin-bottom:10px;">Loading Error</h1>
        <p style="color:#666;">Please refresh or restart the app.</p>
        <button onclick="location.reload()" style="margin-top:20px;padding:10px 20px;border-radius:8px;border:none;background:#00C46A;color:white;font-size:16px;cursor:pointer;">
          Refresh
        </button>
      </div>
    `;
  }
}
