/**
 * Universal Ad Service
 * Uses Median.co JS Bridge for GoNative wrapper apps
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
    gonative?: {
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

// Always log in production for debugging ad issues
const logAd = (message: string, data?: unknown) => {
  const timestamp = new Date().toISOString();
  if (data !== undefined) {
    console.log(`[AdMob ${timestamp}] ${message}`, data);
  } else {
    console.log(`[AdMob ${timestamp}] ${message}`);
  }
};

const logAdError = (message: string, error?: unknown) => {
  const timestamp = new Date().toISOString();
  console.error(`[AdMob ERROR ${timestamp}] ${message}`, error);
};

// ============= ENV HELPERS =============
const isMobileDevice = () => {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
};

const isWrapperUserAgent = () => {
  if (typeof navigator === 'undefined') return false;
  const ua = (navigator.userAgent || '').toLowerCase();
  return ua.includes('median') || ua.includes('gonative');
};

const getWrapperScheme = (): 'median' | 'gonative' | null => {
  if (typeof navigator === 'undefined') return null;
  const ua = (navigator.userAgent || '').toLowerCase();

  // Prefer explicit UA markers
  if (ua.includes('gonative')) return 'gonative';
  if (ua.includes('median')) return 'median';

  // Fallback to whichever global object exists
  if (typeof window !== 'undefined' && window.gonative && !window.median) return 'gonative';
  if (typeof window !== 'undefined' && (window.median || window.gonative)) return 'median';

  return null;
};

// Check for Median JS Bridge object (library)
const isMedianOrGoNative = () => {
  if (typeof window === 'undefined') return false;
  // Check both median and gonative objects
  return !!(window.median?.admob || window.gonative?.admob);
};

const getAdmobBridge = () => {
  if (typeof window === 'undefined') return null;
  // Try median first, then gonative
  return window.median?.admob || window.gonative?.admob || null;
};

const callNativeProtocol = async (path: string): Promise<boolean> => {
  if (typeof window === 'undefined') return false;
  const scheme = getWrapperScheme();
  if (!scheme) return false;

  const href = `${scheme}://${path}`;
  logAd('Calling native protocol', { href });

  try {
    // In Median/GoNative WebViews, this is intercepted by the native layer.
    window.location.href = href;
    await new Promise((r) => setTimeout(r, 400));
    return true;
  } catch (e) {
    logAdError('Native protocol call failed', e);
    return false;
  }
};

// ============= WEB INTERSTITIAL FALLBACK =============
const createWebInterstitial = (): Promise<void> => {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.id = 'web-interstitial-ad';
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.97);
      z-index: 99999;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      font-family: system-ui, -apple-system, sans-serif;
    `;
    
    const duration = 3; // 3 second ad
    
    overlay.innerHTML = `
      <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 32px; border-radius: 20px; text-align: center; max-width: 340px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);">
        <div style="width: 80px; height: 80px; background: linear-gradient(135deg, #22c55e, #16a34a); border-radius: 50%; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 30px rgba(34,197,94,0.4);">
          <span style="font-size: 40px;">🌍</span>
        </div>
        <div style="color: #fff; font-size: 20px; font-weight: 700; margin-bottom: 8px;">Climate Action</div>
        <div style="color: #94a3b8; font-size: 14px; margin-bottom: 24px; line-height: 1.5;">Thanks for supporting our climate mission</div>
        
        <div style="position: relative; width: 100%; height: 8px; background: #334155; border-radius: 4px; overflow: hidden; margin-bottom: 16px;">
          <div id="progress-bar" style="position: absolute; left: 0; top: 0; height: 100%; width: 0%; background: linear-gradient(90deg, #22c55e, #4ade80); transition: width 0.1s linear; border-radius: 4px;"></div>
        </div>
        
        <div id="timer-text" style="color: #4ade80; font-size: 16px; font-weight: 600;">${duration}</div>
      </div>
    `;
    
    document.body.appendChild(overlay);
    
    const progressBar = overlay.querySelector('#progress-bar') as HTMLElement;
    const timerText = overlay.querySelector('#timer-text') as HTMLElement;
    
    let elapsed = 0;
    const intervalMs = 100;
    
    const interval = setInterval(() => {
      elapsed += intervalMs;
      const progress = Math.min((elapsed / (duration * 1000)) * 100, 100);
      const remaining = Math.ceil((duration * 1000 - elapsed) / 1000);
      
      if (progressBar) progressBar.style.width = `${progress}%`;
      if (timerText) timerText.textContent = `${remaining}`;
      
      if (elapsed >= duration * 1000) {
        clearInterval(interval);
        overlay.remove();
        resolve();
      }
    }, intervalMs);
  });
};

// Dev mode simulator (shorter for testing)
const createSimulatedInterstitial = (): Promise<void> => {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.id = 'admob-sim-interstitial';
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
    `;
    
    overlay.innerHTML = `
      <div style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 32px; border-radius: 16px; text-align: center; max-width: 320px;">
        <div style="width: 64px; height: 64px; background: linear-gradient(135deg, #4ade80, #22c55e); border-radius: 12px; margin: 0 auto 16px; display: flex; align-items: center; justify-content: center;">
          <span style="font-size: 32px;">🎬</span>
        </div>
        <div style="color: #fff; font-size: 18px; font-weight: 600; margin-bottom: 8px;">Simulated Ad</div>
        <div style="color: #94a3b8; font-size: 14px; margin-bottom: 20px;">Dev Mode</div>
        <div id="sim-countdown" style="color: #4ade80; font-size: 24px; font-weight: bold;">3</div>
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
        overlay.remove();
        resolve();
      }
    }, 1000);
  });
};

const createSimulatedBanner = () => {
  // Disabled - no simulated banner in dev mode
  return;
};

const removeSimulatedBanner = () => {
  const banner = document.getElementById('admob-sim-banner');
  if (banner) banner.remove();
};

class AdMobService {
  private static instance: AdMobService | null = null;
  private initialized = false;

  private constructor() {
    logAd('AdMobService instance created');
  }

  public static getInstance(): AdMobService {
    if (!AdMobService.instance) {
      AdMobService.instance = new AdMobService();
    }
    return AdMobService.instance;
  }

  private isDevMode(): boolean {
    if (typeof window === 'undefined') return false;
    const hostname = window.location.hostname;

    // IMPORTANT: our hosted preview domain is used inside wrapper apps.
    // Treat it as "production" when running inside Median/GoNative so we don't
    // accidentally show simulated ads instead of real ones.
    const onLovablePreview = hostname.includes('lovableproject.com');

    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      (onLovablePreview && !isWrapperUserAgent())
    );
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;
    
    logAd('Initializing AdMob service...', {
      userAgent: navigator.userAgent,
      hostname: window.location.hostname,
      isMedian: isMedianOrGoNative(),
      isMobile: isMobileDevice(),
      isDevMode: this.isDevMode(),
    });
    
    // Wait for bridge to be available (up to 10 seconds on mobile)
    if (isMobileDevice() && !this.isDevMode()) {
      await this.waitForBridge(10000);
    }
    
    this.initialized = true;
    logAd('AdMob service initialized', { bridgeAvailable: isMedianOrGoNative() });
  }

  private async waitForBridge(timeoutMs: number): Promise<void> {
    const start = Date.now();
    
    while (Date.now() - start < timeoutMs) {
      if (isMedianOrGoNative()) {
        logAd('Median/GoNative bridge detected');
        return;
      }
      await new Promise(r => setTimeout(r, 200));
    }
    
    logAd('Bridge wait timeout - bridge not found');
  }

  async showBannerAd(): Promise<void> {
    logAd('showBannerAd called');

    if (this.isDevMode() && !isMedianOrGoNative()) {
      createSimulatedBanner();
      return;
    }

    const bridge = getAdmobBridge();
    if (bridge?.banner?.enable) {
      logAd('Calling bridge.banner.enable()');
      bridge.banner.enable();
      return;
    }

    // If the bridge library isn't injected, use the protocol handler.
    if (!this.isDevMode() && (await callNativeProtocol('admob/banner/enable'))) {
      return;
    }

    logAd('Banner not available', { bridge: !!bridge, banner: !!bridge?.banner });
  }

  async hideBannerAd(): Promise<void> {
    logAd('hideBannerAd called');

    if (this.isDevMode() && !isMedianOrGoNative()) {
      removeSimulatedBanner();
      return;
    }

    const bridge = getAdmobBridge();
    if (bridge?.banner?.disable) {
      bridge.banner.disable();
      return;
    }

    if (!this.isDevMode()) {
      await callNativeProtocol('admob/banner/disable');
    }
  }

  async showRewardedAd(): Promise<AdMobRewardItem | null> {
    logAd('showRewardedAd called - using interstitial (rewarded not available on Median)');

    // Use interstitial instead - rewarded is not available on Median
    await this.showInterstitialAd();
    return { type: 'coins', amount: 1 };
  }

  async showInterstitialAd(): Promise<void> {
    logAd('showInterstitialAd called');

    // Dev mode - quick simulation
    if (this.isDevMode() && !isMedianOrGoNative()) {
      await createSimulatedInterstitial();
      return;
    }

    const bridge = getAdmobBridge();

    // If Median bridge library is available, use it with retry
    if (bridge?.showInterstitialIfReady) {
      logAd('Calling showInterstitialIfReady via Median bridge');
      
      // Try up to 3 times with delays to allow preloading
      for (let attempt = 1; attempt <= 3; attempt++) {
        logAd(`Interstitial attempt ${attempt}/3`);
        bridge.showInterstitialIfReady();
        
        // Wait for ad to potentially display
        await new Promise((r) => setTimeout(r, 1500));
        
        // If this wasn't the last attempt, wait before retrying
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 2000));
        }
      }
      return;
    }

    // Try native protocol with retry
    if (!this.isDevMode()) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        logAd(`Native protocol attempt ${attempt}/3`);
        if (await callNativeProtocol('admob/showInterstitialIfReady')) {
          await new Promise((r) => setTimeout(r, 1500));
          if (attempt < 3) {
            await new Promise((r) => setTimeout(r, 2000));
          }
        }
      }
      return;
    }

    // Web fallback - show web interstitial experience
    logAd('WEB MODE: Showing web interstitial fallback');
    await createWebInterstitial();
  }

  async isAvailable(): Promise<boolean> {
    // Always available: Median bridge, dev mode, or web fallback
    return true;
  }
  
  async debugBridgeStatus(): Promise<object> {
    const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
    const uaLower = ua.toLowerCase();

    const status = {
      windowMedian: typeof window !== 'undefined' ? !!window.median : false,
      windowGonative: typeof window !== 'undefined' ? !!window.gonative : false,
      medianAdmob: typeof window !== 'undefined' ? !!window.median?.admob : false,
      gonativeAdmob: typeof window !== 'undefined' ? !!window.gonative?.admob : false,
      bridgeAvailable: isMedianOrGoNative(),
      protocolScheme: getWrapperScheme(),
      userAgentHasMedian: uaLower.includes('median'),
      userAgentHasGonative: uaLower.includes('gonative'),
      isMobile: isMobileDevice(),
      isDevMode: this.isDevMode(),
      userAgent: ua || 'N/A',
      hostname: typeof window !== 'undefined' ? window.location.hostname : 'N/A',
    };

    logAd('=== BRIDGE STATUS DEBUG ===', status);
    return status;
  }
}

// Singleton instance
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
