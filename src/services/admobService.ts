/**
 * AdMob Service - Production Ready
 * Uses Median.co JS Bridge for GoNative wrapper apps
 * 
 * CONFIGURATION REQUIRED IN MEDIAN DASHBOARD:
 * - AdMob App ID must be set in Median dashboard under Native Plugins > AdMob
 * - Ad unit IDs (banner, interstitial) configured there
 * - Test mode enabled for debug builds
 * 
 * NOTE: Ads will NOT work in browser or emulator - physical device with updated Play Services required
 */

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
  }
}

export interface AdMobRewardItem {
  type: string;
  amount: number;
}

// Logging - log important events once per session
const loggedMessages = new Set<string>();

const logOnce = (key: string, message: string, data?: unknown) => {
  if (loggedMessages.has(key)) return;
  loggedMessages.add(key);
  const timestamp = new Date().toISOString();
  if (data !== undefined) {
    console.log(`[AdMob ${timestamp}] ${message}`, data);
  } else {
    console.log(`[AdMob ${timestamp}] ${message}`);
  }
};

const logAd = (message: string, data?: unknown) => {
  const timestamp = new Date().toISOString();
  if (data !== undefined) {
    console.log(`[AdMob ${timestamp}] ${message}`, data);
  } else {
    console.log(`[AdMob ${timestamp}] ${message}`);
  }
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

  if (ua.includes('gonative')) return 'gonative';
  if (ua.includes('median')) return 'median';
  if (typeof window !== 'undefined' && window.gonative && !window.median) return 'gonative';
  if (typeof window !== 'undefined' && (window.median || window.gonative)) return 'median';

  return null;
};

const isMedianOrGoNative = () => {
  if (typeof window === 'undefined') return false;
  return !!(window.median?.admob || window.gonative?.admob);
};

const getAdmobBridge = () => {
  if (typeof window === 'undefined') return null;
  return window.median?.admob || window.gonative?.admob || null;
};

// ============= RETRY STATE =============
// Prevent rapid retry loops - minimum 30s between ad load attempts
const MIN_RETRY_INTERVAL_MS = 30000;
let lastInterstitialAttempt = 0;
let interstitialFailCount = 0;
const MAX_FAILURES_BEFORE_COOLDOWN = 3;
const FAILURE_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

const canAttemptInterstitial = (): boolean => {
  const now = Date.now();
  
  // If we've failed too many times, enforce a longer cooldown
  if (interstitialFailCount >= MAX_FAILURES_BEFORE_COOLDOWN) {
    const timeSinceLastAttempt = now - lastInterstitialAttempt;
    if (timeSinceLastAttempt < FAILURE_COOLDOWN_MS) {
      return false;
    }
    // Reset after cooldown
    interstitialFailCount = 0;
  }
  
  // Normal minimum interval
  return (now - lastInterstitialAttempt) >= MIN_RETRY_INTERVAL_MS;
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
    
    const duration = 3;
    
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

// Dev mode simulator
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
        <div id="sim-countdown" style="color: #4ade80; font-size: 24px; font-weight: bold;">2</div>
      </div>
    `;
    
    document.body.appendChild(overlay);
    
    let countdown = 2;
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

class AdMobService {
  private static instance: AdMobService | null = null;
  private initialized = false;

  private constructor() {
    // Log init once
    logOnce('init', 'AdMobService instance created');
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

    const onLovablePreview = hostname.includes('lovableproject.com') || hostname.includes('lovable.app');

    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      (onLovablePreview && !isWrapperUserAgent())
    );
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;
    
    // Log status once at init
    logOnce('status', 'AdMob service initializing', {
      isWrapper: isWrapperUserAgent(),
      isMobile: isMobileDevice(),
      bridgeAvailable: isMedianOrGoNative(),
      isDevMode: this.isDevMode(),
    });
    
    // Wait for bridge on mobile (but not too long)
    if (isMobileDevice() && !this.isDevMode()) {
      await this.waitForBridge(5000);
    }
    
    this.initialized = true;
    
    logOnce('ready', 'AdMob service ready', { 
      bridgeAvailable: isMedianOrGoNative(),
      adsWillWork: isMedianOrGoNative() && isWrapperUserAgent()
    });
  }

  private async waitForBridge(timeoutMs: number): Promise<void> {
    const start = Date.now();
    
    while (Date.now() - start < timeoutMs) {
      if (isMedianOrGoNative()) {
        logOnce('bridge-found', 'Median/GoNative AdMob bridge detected');
        return;
      }
      await new Promise(r => setTimeout(r, 500));
    }
    
    logOnce('bridge-timeout', 'AdMob bridge wait timeout - ads may not be available');
  }

  async showBannerAd(): Promise<void> {
    if (this.isDevMode() && !isMedianOrGoNative()) {
      // No simulated banner in dev mode
      return;
    }

    const bridge = getAdmobBridge();
    if (bridge?.banner?.enable) {
      logOnce('banner-enable', 'Enabling banner ad');
      bridge.banner.enable();
    }
  }

  async hideBannerAd(): Promise<void> {
    if (this.isDevMode() && !isMedianOrGoNative()) {
      return;
    }

    const bridge = getAdmobBridge();
    if (bridge?.banner?.disable) {
      bridge.banner.disable();
    }
  }

  async showRewardedAd(): Promise<AdMobRewardItem | null> {
    logOnce('rewarded-note', 'Rewarded ads use interstitial fallback on Median');
    await this.showInterstitialAd();
    return { type: 'coins', amount: 1 };
  }

  async showInterstitialAd(): Promise<void> {
    // Dev mode - quick simulation
    if (this.isDevMode() && !isMedianOrGoNative()) {
      await createSimulatedInterstitial();
      return;
    }

    // Check if we can attempt (rate limiting)
    if (!canAttemptInterstitial()) {
      logAd('Interstitial attempt rate-limited, skipping');
      return;
    }

    lastInterstitialAttempt = Date.now();

    const bridge = getAdmobBridge();

    if (bridge?.showInterstitialIfReady) {
      logAd('Calling showInterstitialIfReady');
      bridge.showInterstitialIfReady();
      
      // We can't detect if it actually showed, so just wait a moment
      await new Promise(r => setTimeout(r, 500));
      return;
    }

    // No bridge available
    if (!isWrapperUserAgent()) {
      // Web fallback
      logOnce('web-fallback', 'Using web interstitial fallback');
      await createWebInterstitial();
      return;
    }

    // In wrapper but no bridge - log once and fail silently
    logOnce('no-bridge', 'In wrapper app but AdMob bridge not available - check Median dashboard config');
    interstitialFailCount++;
  }

  async isAvailable(): Promise<boolean> {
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
      lastInterstitialAttempt: lastInterstitialAttempt ? new Date(lastInterstitialAttempt).toISOString() : 'never',
      interstitialFailCount,
    };

    // Log once for debugging
    logOnce('debug-status', '=== BRIDGE STATUS ===', status);
    return status;
  }

  /**
   * Reset rate limiting (for testing)
   */
  resetRateLimits(): void {
    lastInterstitialAttempt = 0;
    interstitialFailCount = 0;
    logAd('Rate limits reset');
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
  },
  resetRateLimits: () => {
    if (!_instance) _instance = AdMobService.getInstance();
    return _instance.resetRateLimits();
  }
};
