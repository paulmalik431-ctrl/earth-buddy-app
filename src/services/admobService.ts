/**
 * Universal Ad Service
 * Safe wrapper for Median.co JS Bridge AdMob integration
 * Uses Interstitial ads with countdown timer for reward verification
 * Includes simulator for browser/dev environments
 */

// Check for Median JS Bridge
declare global {
  interface Window {
    median?: {
      admob?: {
        showInterstitialIfReady?: () => void;
        showInterstitialOnNextPageLoadIfReady?: () => void;
        banner?: {
          enable: () => void;
          disable: () => void;
        };
      };
    };
    __medianSimulatorInitialized?: boolean;
  }
}

export interface AdMobRewardItem {
  type: string;
  amount: number;
}

// Logging utility - only logs in development
const isDev = typeof window !== 'undefined' && 
  (window.location.hostname === 'localhost' || 
   window.location.hostname === '127.0.0.1' || 
   window.location.hostname.includes('lovableproject.com'));

const logAd = (message: string, data?: unknown) => {
  if (!isDev) return;
  const timestamp = new Date().toISOString();
  if (data !== undefined) {
    console.log(`[AdMob ${timestamp}] ${message}`, data);
  } else {
    console.log(`[AdMob ${timestamp}] ${message}`);
  }
};

const logAdError = (message: string, error?: unknown) => {
  if (!isDev) return;
  const timestamp = new Date().toISOString();
  console.error(`[AdMob ERROR ${timestamp}] ${message}`, error);
};

// ============= ENV HELPERS =============
const isMobileDevice = () => {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
};

const isNativeMedianUserAgent = () => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /gonative|median/i.test(ua);
};

// ============= MEDIAN SIMULATOR =============
// Creates a simulated Median bridge for browser/dev testing

const createSimulatedInterstitial = (): Promise<void> => {
  return new Promise((resolve) => {
    // Create overlay
    const overlay = document.createElement('div');
    overlay.id = 'median-sim-interstitial';
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.95);
      z-index: 99999;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-family: system-ui, -apple-system, sans-serif;
      animation: fadeIn 0.2s ease-out;
    `;
    
    overlay.innerHTML = `
      <style>
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }
      </style>
      <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 32px; border-radius: 16px; text-align: center; max-width: 320px; box-shadow: 0 25px 50px rgba(0,0,0,0.5);">
        <div style="width: 64px; height: 64px; background: linear-gradient(135deg, #4ade80, #22c55e); border-radius: 12px; margin: 0 auto 16px; display: flex; align-items: center; justify-content: center; animation: pulse 2s infinite;">
          <span style="font-size: 32px;">🎬</span>
        </div>
        <div style="color: #fff; font-size: 18px; font-weight: 600; margin-bottom: 8px;">Simulated Ad</div>
        <div style="color: #94a3b8; font-size: 14px; margin-bottom: 20px;">Median Simulator - Dev Mode</div>
        <div id="sim-countdown" style="color: #4ade80; font-size: 24px; font-weight: bold;">3</div>
        <div style="color: #64748b; font-size: 12px; margin-top: 8px;">Ad will close automatically</div>
      </div>
    `;
    
    document.body.appendChild(overlay);
    
    let countdown = 3;
    const countdownEl = overlay.querySelector('#sim-countdown');
    
    const interval = setInterval(() => {
      countdown--;
      if (countdownEl) countdownEl.textContent = countdown.toString();
      
      if (countdown <= 0) {
        clearInterval(interval);
        overlay.style.opacity = '0';
        overlay.style.transition = 'opacity 0.2s';
        setTimeout(() => {
          overlay.remove();
          resolve();
        }, 200);
      }
    }, 1000);
  });
};

const createSimulatedBanner = () => {
  // Remove existing banner if any
  const existing = document.getElementById('median-sim-banner');
  if (existing) existing.remove();
  
  const banner = document.createElement('div');
  banner.id = 'median-sim-banner';
  banner.style.cssText = `
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    height: 50px;
    background: linear-gradient(90deg, #1e293b 0%, #334155 50%, #1e293b 100%);
    z-index: 99998;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    font-family: system-ui, -apple-system, sans-serif;
    border-top: 1px solid #475569;
    animation: slideUp 0.3s ease-out;
  `;
  
  banner.innerHTML = `
    <style>@keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }</style>
    <span style="font-size: 16px;">📢</span>
    <span style="color: #94a3b8; font-size: 12px;">Simulated Banner Ad</span>
    <span style="color: #4ade80; font-size: 10px; background: #166534; padding: 2px 6px; border-radius: 4px;">DEV</span>
  `;
  
  document.body.appendChild(banner);
  logAd('SIMULATOR: Banner ad shown');
};

const removeSimulatedBanner = () => {
  const banner = document.getElementById('median-sim-banner');
  if (banner) {
    banner.style.opacity = '0';
    banner.style.transition = 'opacity 0.2s';
    setTimeout(() => banner.remove(), 200);
    logAd('SIMULATOR: Banner ad hidden');
  }
};

const initializeMedianSimulator = () => {
  if (typeof window === 'undefined') return;
  if (window.__medianSimulatorInitialized) return;

  // Only simulate on desktop web. On any mobile device (incl. WebViews/wrappers), never touch window.median.
  if (isMobileDevice()) return;

  // Never simulate inside the real Median/GoNative wrapper.
  // In the app, the bridge may appear asynchronously; we must not overwrite window.median.
  if (isNativeMedianUserAgent()) {
    logAd('Median/GoNative user-agent detected, skipping simulator');
    return;
  }

  // If something already created window.median, assume it's the real bridge (or another integration)
  // and do not overwrite it.
  if (window.median) {
    logAd('Existing window.median detected, skipping simulator');
    return;
  }

  logAd('SIMULATOR: Initializing Median simulator (works like Android)');

  window.median = {
    admob: {
      showInterstitialIfReady: () => {
        logAd('SIMULATOR: showInterstitialIfReady called');
        createSimulatedInterstitial();
      },
      showInterstitialOnNextPageLoadIfReady: () => {
        logAd('SIMULATOR: showInterstitialOnNextPageLoadIfReady queued');
        // Queue for next navigation - store in sessionStorage
        sessionStorage.setItem('median_queued_interstitial', 'true');
      },
      banner: {
        enable: () => {
          logAd('SIMULATOR: banner.enable called');
          createSimulatedBanner();
        },
        disable: () => {
          logAd('SIMULATOR: banner.disable called');
          removeSimulatedBanner();
        },
      },
    },
  };

  // Check for queued interstitial on page load
  if (sessionStorage.getItem('median_queued_interstitial') === 'true') {
    sessionStorage.removeItem('median_queued_interstitial');
    logAd('SIMULATOR: Showing queued interstitial from previous page');
    setTimeout(() => createSimulatedInterstitial(), 500);
  }

  window.__medianSimulatorInitialized = true;
  logAd('SIMULATOR: Median simulator ready');
};

// Auto-initialize simulator on script load in dev environments
const autoInitSimulator = () => {
  if (typeof window === 'undefined') return;

  // Only simulate on desktop web.
  if (isMobileDevice()) return;

  // Never auto-init in the native wrapper.
  if (isNativeMedianUserAgent()) return;

  const hostname = window.location.hostname;
  const isDevEnv =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.includes('lovableproject.com') ||
    hostname.includes('preview');

  if (isDevEnv) {
    // Small delay to ensure DOM is ready
    setTimeout(initializeMedianSimulator, 100);
  }
};

autoInitSimulator();

class AdMobService {
  private static instance: AdMobService | null = null;
  private initialized = false;

  private constructor() {
    logAd('AdMobService instance created');
  }

  public static getInstance(): AdMobService {
    if (!AdMobService.instance) {
      logAd('Creating new AdMobService singleton instance');
      AdMobService.instance = new AdMobService();
    }
    return AdMobService.instance;
  }

  private isDevMode(): boolean {
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';

    const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
    const isLovablePreview = hostname.includes('lovableproject.com');
    const isPreview = hostname.includes('preview');

    // Only simulate ads in desktop dev/preview environments.
    // In mobile (incl. wrapped apps), we want to use the real Median bridge.
    const isMobile = isMobileDevice();
    const result = isLocalhost || ((isLovablePreview || isPreview) && !isMobile);

    logAd('Dev mode check', {
      hostname,
      isLocalhost,
      isLovablePreview,
      isPreview,
      isMobile,
      isDevMode: result,
    });

    return result;
  }

  private peekMedianAdmob() {
    try {
      if (typeof window === 'undefined') return null;
      return window.median?.admob ?? null;
    } catch {
      return null;
    }
  }

  private async waitForMedianAdmob(timeoutMs?: number, intervalMs = 125) {
    const effectiveTimeoutMs = timeoutMs ??
      ((isNativeMedianUserAgent() || isMobileDevice()) ? 15000 : 2500);

    const start = Date.now();
    let admob = this.peekMedianAdmob();

    if (admob) return admob;

    logAd('Median JS Bridge not ready yet - waiting', {
      timeoutMs: effectiveTimeoutMs,
      intervalMs,
    });

    while (!admob && Date.now() - start < effectiveTimeoutMs) {
      await new Promise((r) => setTimeout(r, intervalMs));
      admob = this.peekMedianAdmob();
    }

    if (admob) {
      logAd('Median JS Bridge became available');
    } else {
      logAd('Median JS Bridge still not available after wait');
    }

    return admob;
  }

  private safeGetMedian() {
    try {
      logAd('Checking for Median JS Bridge...', {
        windowDefined: typeof window !== 'undefined',
        medianExists: typeof window !== 'undefined' && !!window.median,
        admobExists: typeof window !== 'undefined' && !!window.median?.admob,
      });

      if (typeof window !== 'undefined' && window.median?.admob) {
        logAd('Median JS Bridge found and available');
        return window.median.admob;
      }

      logAd('Median JS Bridge NOT available');
    } catch (e) {
      logAdError('Error checking Median bridge', e);
    }
    return null;
  }

  async initialize(): Promise<void> {
    logAd('Initialize called', { alreadyInitialized: this.initialized });
    
    if (this.initialized) {
      logAd('Already initialized, skipping');
      return;
    }
    
    try {
      // Ensure simulator is initialized in dev mode
      initializeMedianSimulator();
      
      const median = await this.waitForMedianAdmob();
      if (median) {
        this.initialized = true;
        logAd('Successfully initialized with Median bridge');
      } else {
        logAd('Initialization completed - no Median bridge available');
      }
    } catch (error) {
      logAdError('Initialization error', error);
    }
  }

  async showBannerAd(): Promise<void> {
    logAd('showBannerAd called');
    try {
      const median = await this.waitForMedianAdmob();
      if (median?.banner) {
        logAd('Enabling banner ad');
        median.banner.enable();
        logAd('Banner ad enabled successfully');
      } else {
        logAd('Cannot show banner - Median bridge or banner not available');
      }
    } catch (error) {
      logAdError('Error showing banner ad', error);
    }
  }

  async hideBannerAd(): Promise<void> {
    logAd('hideBannerAd called');
    try {
      const median = await this.waitForMedianAdmob();
      if (median?.banner) {
        logAd('Disabling banner ad');
        median.banner.disable();
        logAd('Banner ad disabled successfully');
      } else {
        logAd('Cannot hide banner - Median bridge or banner not available');
      }
    } catch (error) {
      logAdError('Error hiding banner ad', error);
    }
  }

  /**
   * Shows an interstitial ad and returns a reward
   * Uses Median.co's interstitial ads (Median doesn't support rewarded ads)
   * Tries immediate display first, then queues for next page load as fallback
   */
  async showRewardedAd(): Promise<AdMobRewardItem | null> {
    logAd('showRewardedAd called - requesting interstitial ad');

    try {
      const median = await this.waitForMedianAdmob();

      if (!median) {
        logAd('Median bridge not available');

        if (this.isDevMode()) {
          logAd('DEV MODE: Simulating ad display (500ms delay)');
          await new Promise((resolve) => setTimeout(resolve, 500));
          const reward = { type: 'coins', amount: 1 };
          logAd('DEV MODE: Simulated ad complete, returning reward', reward);
          return reward;
        }

        logAd('Not in dev mode and no Median bridge - returning null (no reward)');
        return null;
      }

      const canShowNow = typeof median.showInterstitialIfReady === 'function';
      const canQueue = typeof median.showInterstitialOnNextPageLoadIfReady === 'function';

      if (!canShowNow && !canQueue) {
        logAd('Median AdMob API present but no interstitial methods found');
        return null;
      }

      // Try to show immediately if ready
      if (canShowNow) {
        logAd('Calling median.showInterstitialIfReady()');
        median.showInterstitialIfReady();
      }

      // Also queue one for next navigation as backup
      if (canQueue) {
        logAd('Also queuing interstitial for next page load');
        median.showInterstitialOnNextPageLoadIfReady();
      }

      logAd('Interstitial ad requested successfully');

      // Short delay to allow the native layer to present the interstitial
      await new Promise((resolve) => setTimeout(resolve, 350));

      const reward = { type: 'coins', amount: 1 };
      logAd('Returning reward after ad request', reward);
      return reward;
    } catch (error) {
      logAdError('Error showing rewarded ad', error);
      return null;
    }
  }

  async showInterstitialAd(): Promise<void> {
    logAd('showInterstitialAd called');

    try {
      const median = await this.waitForMedianAdmob();
      if (median) {
        logAd('Median admob object keys:', Object.keys(median));

        const canShowNow = typeof median.showInterstitialIfReady === 'function';
        const canQueue = typeof median.showInterstitialOnNextPageLoadIfReady === 'function';

        if (canShowNow) {
          logAd('Calling median.showInterstitialIfReady() for interstitial');
          median.showInterstitialIfReady();
        } else {
          logAd('showInterstitialIfReady is NOT a function, type:', typeof median.showInterstitialIfReady);
        }

        if (canQueue) {
          logAd('Queuing interstitial for next page load (backup)');
          median.showInterstitialOnNextPageLoadIfReady();
        }

        // Short delay to allow the native layer to present the interstitial
        await new Promise((resolve) => setTimeout(resolve, 250));

        logAd('Interstitial ad request completed');
      } else {
        logAd('Cannot show interstitial - Median bridge not available');

        if (this.isDevMode()) {
          logAd('DEV MODE: Would show interstitial here');
        }
      }
    } catch (error) {
      logAdError('Error showing interstitial ad', error);
      throw error;
    }
  }

  async isAvailable(): Promise<boolean> {
    const available = !!this.peekMedianAdmob();
    logAd('isAvailable check', { available });
    return available;
  }
  
  // Debug method to check full bridge status
  async debugBridgeStatus(): Promise<void> {
    logAd('=== FULL BRIDGE STATUS DEBUG ===');
    logAd('Window object exists', typeof window !== 'undefined');
    logAd('window.median exists', typeof window !== 'undefined' && !!window.median);
    logAd('window.median.admob exists', typeof window !== 'undefined' && !!window.median?.admob);
    
    if (typeof window !== 'undefined' && window.median) {
      logAd('window.median contents', Object.keys(window.median));
      if (window.median.admob) {
        logAd('window.median.admob contents', Object.keys(window.median.admob));
      }
    }
    
    logAd('isDevMode', this.isDevMode());
    logAd('initialized', this.initialized);
    logAd('=== END DEBUG ===');
  }
}

// Lazy initialization
let _instance: AdMobService | null = null;

export const admobService = {
  initialize: () => {
    if (!_instance) _instance = AdMobService.getInstance();
    return _instance.initialize();
  },
  showBannerAd: () => {
    if (!_instance) _instance = AdMobService.getInstance();
    return _instance.showBannerAd();
  },
  hideBannerAd: () => {
    if (!_instance) _instance = AdMobService.getInstance();
    return _instance.hideBannerAd();
  },
  showRewardedAd: () => {
    if (!_instance) _instance = AdMobService.getInstance();
    return _instance.showRewardedAd();
  },
  showInterstitialAd: () => {
    if (!_instance) _instance = AdMobService.getInstance();
    return _instance.showInterstitialAd();
  },
  isAvailable: () => {
    if (!_instance) _instance = AdMobService.getInstance();
    return _instance.isAvailable();
  },
  debugBridgeStatus: () => {
    if (!_instance) _instance = AdMobService.getInstance();
    return _instance.debugBridgeStatus();
  }
};
