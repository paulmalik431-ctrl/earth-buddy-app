/**
 * AdManager - Unified ad management for all app actions
 * 
 * Single source of truth for:
 * - Start Mining
 * - Support/Take Action
 * - Streak Recovery
 * - Boost activation
 * 
 * Features:
 * - Non-blocking ad display
 * - Automatic timeout (8s max wait)
 * - Consistent error handling
 * - Performance logging
 */

import { admobService } from './admobService';
import { adFrequencyManager } from './adFrequencyManager';

// No-op stub (perfLogger removed)
const logAdPerf = (..._args: any[]) => {};

// Maximum time to wait for an ad to load/show
const AD_TIMEOUT_MS = 8000;

// Track in-flight ad requests to prevent duplicate calls
let activeAdPromise: Promise<boolean> | null = null;

export type AdContext = 
  | 'mining_start'
  | 'project_action'
  | 'streak_recovery'
  | 'boost_activation';

interface AdResult {
  shown: boolean;
  skipped: boolean;
  error?: string;
}

/**
 * Show interstitial ad with timeout - never blocks the app
 */
async function showInterstitialWithTimeout(): Promise<boolean> {
  const startTime = performance.now();
  
  const timeoutPromise = new Promise<boolean>((resolve) => {
    setTimeout(() => {
      logAdPerf('fail', 'interstitial', AD_TIMEOUT_MS, 'timeout');
      resolve(false);
    }, AD_TIMEOUT_MS);
  });
  
  const adPromise = (async () => {
    try {
      logAdPerf('show', 'interstitial');
      await admobService.showInterstitialAd();
      const duration = performance.now() - startTime;
      logAdPerf('closed', 'interstitial', Math.round(duration));
      return true;
    } catch (err: any) {
      const duration = performance.now() - startTime;
      logAdPerf('fail', 'interstitial', Math.round(duration), err.message);
      return false;
    }
  })();
  
  return Promise.race([adPromise, timeoutPromise]);
}

/**
 * Show ad for a specific context
 * Returns immediately if ad is not ready or frequency-capped
 */
export async function showAdForContext(context: AdContext): Promise<AdResult> {
  // Prevent concurrent ad calls
  if (activeAdPromise) {
    console.log('[AdManager] Ad already in progress, skipping');
    return { shown: false, skipped: true };
  }
  
  try {
    // Check frequency limits
    let canShow = false;
    
    switch (context) {
      case 'mining_start':
        canShow = adFrequencyManager.canShowSessionInterstitial();
        break;
      case 'project_action':
        canShow = adFrequencyManager.canShowProjectInterstitial();
        break;
      case 'streak_recovery':
      case 'boost_activation':
        // Always allow for these high-value actions
        canShow = adFrequencyManager.canShowInterstitial();
        break;
      default:
        canShow = false;
    }
    
    if (!canShow) {
      console.log(`[AdManager] Ad skipped for ${context} (frequency cap)`);
      return { shown: false, skipped: true };
    }
    
    // Show ad with timeout
    activeAdPromise = showInterstitialWithTimeout();
    const shown = await activeAdPromise;
    
    // Record the ad shown
    if (shown) {
      switch (context) {
        case 'mining_start':
          adFrequencyManager.recordSessionInterstitialShown();
          break;
        case 'project_action':
          adFrequencyManager.recordProjectInterstitialShown();
          break;
        default:
          adFrequencyManager.recordInterstitialShown();
      }
    }
    
    return { shown, skipped: false };
  } catch (err: any) {
    console.error('[AdManager] Error showing ad:', err);
    return { shown: false, skipped: false, error: err.message };
  } finally {
    activeAdPromise = null;
  }
}

/**
 * Initialize banner ad (deferred, non-blocking)
 */
export function initBannerDeferred(delayMs: number = 3000): void {
  setTimeout(() => {
    logAdPerf('init', 'banner');
    admobService.showBannerAd().catch(err => {
      logAdPerf('fail', 'banner', undefined, err.message);
    });
  }, delayMs);
}

/**
 * Hide banner ad
 */
export function hideBanner(): void {
  admobService.hideBannerAd();
}

/**
 * Reset ad frequency limits (for new session)
 */
export function resetAdSession(): void {
  adFrequencyManager.resetSession();
}

// Export unified AdManager
export const adManager = {
  showAdForContext,
  initBannerDeferred,
  hideBanner,
  resetAdSession,
};
