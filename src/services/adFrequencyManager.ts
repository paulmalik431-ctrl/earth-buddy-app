/**
 * Ad Frequency Manager
 * Handles frequency caps and smart ad timing
 */

const STORAGE_KEYS = {
  LAST_INTERSTITIAL: 'eco_last_interstitial',
  FIRST_OPEN_TODAY: 'eco_first_open_date',
  SESSION_INTERSTITIAL_SHOWN: 'eco_session_interstitial',
  LAST_PROJECT_INTERSTITIAL: 'eco_last_project_interstitial',
};

// Frequency caps in milliseconds
const INTERSTITIAL_COOLDOWN = 6 * 60 * 60 * 1000; // 6 hours
const PROJECT_INTERSTITIAL_COOLDOWN = 10 * 60 * 1000; // 10 minutes

const getToday = () => new Date().toDateString();

class AdFrequencyManager {
  private sessionInterstitialShown = false;

  /**
   * Check if this is the first app open of the day
   */
  isFirstOpenToday(): boolean {
    const lastOpenDate = localStorage.getItem(STORAGE_KEYS.FIRST_OPEN_TODAY);
    const today = getToday();
    
    if (lastOpenDate !== today) {
      localStorage.setItem(STORAGE_KEYS.FIRST_OPEN_TODAY, today);
      return true;
    }
    return false;
  }

  /**
   * Check if we can show an interstitial ad (general)
   */
  canShowInterstitial(): boolean {
    // Never on first open of the day
    if (this.isFirstOpenToday()) {
      console.log('[AdFreq] Blocked: First open today');
      return false;
    }

    // Check cooldown
    const lastShown = localStorage.getItem(STORAGE_KEYS.LAST_INTERSTITIAL);
    if (lastShown) {
      const elapsed = Date.now() - parseInt(lastShown, 10);
      if (elapsed < INTERSTITIAL_COOLDOWN) {
        console.log('[AdFreq] Blocked: Cooldown active', { 
          remaining: Math.round((INTERSTITIAL_COOLDOWN - elapsed) / 60000) + ' min' 
        });
        return false;
      }
    }

    return true;
  }

  /**
   * Check if we can show interstitial during mining session
   */
  canShowSessionInterstitial(): boolean {
    if (this.sessionInterstitialShown) {
      console.log('[AdFreq] Blocked: Already shown this session');
      return false;
    }
    return this.canShowInterstitial();
  }

  /**
   * Check if we can show interstitial on project CTA
   */
  canShowProjectInterstitial(): boolean {
    const lastShown = localStorage.getItem(STORAGE_KEYS.LAST_PROJECT_INTERSTITIAL);
    if (lastShown) {
      const elapsed = Date.now() - parseInt(lastShown, 10);
      if (elapsed < PROJECT_INTERSTITIAL_COOLDOWN) {
        console.log('[AdFreq] Blocked: Project interstitial cooldown', {
          remaining: Math.round((PROJECT_INTERSTITIAL_COOLDOWN - elapsed) / 1000) + ' sec'
        });
        return false;
      }
    }
    return true;
  }

  /**
   * Record that an interstitial was shown
   */
  recordInterstitialShown(): void {
    localStorage.setItem(STORAGE_KEYS.LAST_INTERSTITIAL, Date.now().toString());
    console.log('[AdFreq] Recorded interstitial shown');
  }

  /**
   * Record session interstitial was shown
   */
  recordSessionInterstitialShown(): void {
    this.sessionInterstitialShown = true;
    this.recordInterstitialShown();
  }

  /**
   * Record project interstitial was shown
   */
  recordProjectInterstitialShown(): void {
    localStorage.setItem(STORAGE_KEYS.LAST_PROJECT_INTERSTITIAL, Date.now().toString());
    this.recordInterstitialShown();
  }

  /**
   * Reset session state (call on new session start)
   */
  resetSession(): void {
    this.sessionInterstitialShown = false;
  }

  /**
   * Get time until next interstitial is allowed
   */
  getInterstitialCooldownRemaining(): number {
    const lastShown = localStorage.getItem(STORAGE_KEYS.LAST_INTERSTITIAL);
    if (!lastShown) return 0;
    
    const elapsed = Date.now() - parseInt(lastShown, 10);
    return Math.max(0, INTERSTITIAL_COOLDOWN - elapsed);
  }
}

export const adFrequencyManager = new AdFrequencyManager();
