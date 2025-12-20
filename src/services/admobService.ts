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

// ============= WEB REWARDED AD FALLBACK =============
const createWebRewardedAd = (): Promise<boolean> => {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.id = 'web-rewarded-ad';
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
    
    const duration = 5; // 5 second ad
    let cancelled = false;
    
    overlay.innerHTML = `
      <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 32px; border-radius: 20px; text-align: center; max-width: 340px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);">
        <div style="width: 80px; height: 80px; background: linear-gradient(135deg, #22c55e, #16a34a); border-radius: 50%; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 30px rgba(34,197,94,0.4);">
          <span style="font-size: 40px;">🌍</span>
        </div>
        <div style="color: #fff; font-size: 20px; font-weight: 700; margin-bottom: 8px;">Support Climate Action</div>
        <div style="color: #94a3b8; font-size: 14px; margin-bottom: 24px; line-height: 1.5;">Watch this short message to earn your reward and support our mission</div>
        
        <div style="position: relative; width: 100%; height: 8px; background: #334155; border-radius: 4px; overflow: hidden; margin-bottom: 16px;">
          <div id="progress-bar" style="position: absolute; left: 0; top: 0; height: 100%; width: 0%; background: linear-gradient(90deg, #22c55e, #4ade80); transition: width 0.1s linear; border-radius: 4px;"></div>
        </div>
        
        <div id="timer-text" style="color: #4ade80; font-size: 16px; font-weight: 600; margin-bottom: 20px;">${duration} seconds remaining</div>
        
        <button id="skip-btn" style="background: transparent; border: 1px solid #475569; color: #64748b; padding: 10px 24px; border-radius: 8px; cursor: pointer; font-size: 14px; transition: all 0.2s;">
          Skip (no reward)
        </button>
      </div>
    `;
    
    document.body.appendChild(overlay);
    
    const progressBar = overlay.querySelector('#progress-bar') as HTMLElement;
    const timerText = overlay.querySelector('#timer-text') as HTMLElement;
    const skipBtn = overlay.querySelector('#skip-btn') as HTMLElement;
    
    skipBtn?.addEventListener('click', () => {
      cancelled = true;
      overlay.remove();
      resolve(false);
    });
    
    let elapsed = 0;
    const intervalMs = 100;
    
    const interval = setInterval(() => {
      if (cancelled) {
        clearInterval(interval);
        return;
      }
      
      elapsed += intervalMs;
      const progress = Math.min((elapsed / (duration * 1000)) * 100, 100);
      const remaining = Math.ceil((duration * 1000 - elapsed) / 1000);
      
      if (progressBar) progressBar.style.width = `${progress}%`;
      if (timerText) timerText.textContent = `${remaining} second${remaining !== 1 ? 's' : ''} remaining`;
      
      if (elapsed >= duration * 1000) {
        clearInterval(interval);
        
        // Success animation
        if (timerText) {
          timerText.innerHTML = `<span style="color: #4ade80;">✓ Reward earned!</span>`;
        }
        
        setTimeout(() => {
          overlay.remove();
          resolve(true);
        }, 800);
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
    return hostname === 'localhost' || 
           hostname === '127.0.0.1' || 
           hostname.includes('lovableproject.com');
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
    } else {
      logAd('Banner not available', { bridge: !!bridge, banner: !!bridge?.banner });
    }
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
    }
  }

  async showRewardedAd(): Promise<AdMobRewardItem | null> {
    logAd('showRewardedAd called');

    const bridge = getAdmobBridge();
    
    // If Median bridge is available, use it
    if (bridge) {
      logAd('Using Median bridge for rewarded ad', {
        showInterstitialIfReady: typeof bridge?.showInterstitialIfReady,
      });

      if (typeof bridge.showInterstitialIfReady === 'function') {
        logAd('Calling showInterstitialIfReady');
        bridge.showInterstitialIfReady();
        
        // Give time for ad to display
        await new Promise(r => setTimeout(r, 500));
        
        return { type: 'coins', amount: 1 };
      }

      logAdError('showInterstitialIfReady not available on bridge');
      return null;
    }

    // Dev mode - quick simulation
    if (this.isDevMode()) {
      logAd('DEV MODE: Quick simulated rewarded ad');
      await createSimulatedInterstitial();
      return { type: 'coins', amount: 1 };
    }

    // Web fallback - show web rewarded ad experience
    logAd('WEB MODE: Showing web rewarded ad fallback');
    const completed = await createWebRewardedAd();
    
    if (completed) {
      return { type: 'coins', amount: 1 };
    }
    
    logAd('User skipped web rewarded ad');
    return null;
  }

  async showInterstitialAd(): Promise<void> {
    logAd('showInterstitialAd called');

    if (this.isDevMode() && !isMedianOrGoNative()) {
      await createSimulatedInterstitial();
      return;
    }

    const bridge = getAdmobBridge();
    logAd('Bridge status for interstitial', {
      bridgeExists: !!bridge,
      showInterstitialIfReady: typeof bridge?.showInterstitialIfReady,
    });

    if (bridge?.showInterstitialIfReady) {
      logAd('Calling showInterstitialIfReady');
      bridge.showInterstitialIfReady();
    } else {
      logAdError('Interstitial not available on bridge');
    }
  }

  async isAvailable(): Promise<boolean> {
    // Always available: Median bridge, dev mode, or web fallback
    return true;
  }
  
  async debugBridgeStatus(): Promise<object> {
    const status = {
      windowMedian: typeof window !== 'undefined' ? !!window.median : false,
      windowGonative: typeof window !== 'undefined' ? !!window.gonative : false,
      medianAdmob: typeof window !== 'undefined' ? !!window.median?.admob : false,
      gonativeAdmob: typeof window !== 'undefined' ? !!window.gonative?.admob : false,
      bridgeAvailable: isMedianOrGoNative(),
      isMobile: isMobileDevice(),
      isDevMode: this.isDevMode(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'N/A',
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
