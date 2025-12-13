/**
 * Median.co Ad Service
 * Integrates with Median's JavaScript Bridge for AdMob ads
 * Docs: https://median.co/docs/admob-native-ads
 */

declare global {
  interface Window {
    median?: {
      admob?: {
        showInterstitialIfReady: () => void;
        showInterstitialOnNextPageLoadIfReady: () => void;
        banner: {
          enable: () => void;
          disable: () => void;
        };
        request: {
          tracking: (options?: { callback?: (result: { status: string }) => void }) => Promise<{ status: string }>;
          consent: (options?: { callback?: (result: { success: boolean }) => void }) => Promise<{ success: boolean }>;
        };
      };
    };
  }
}

class MedianAdService {
  private static instance: MedianAdService;
  private isMedianAvailable = false;

  private constructor() {
    this.checkAvailability();
  }

  public static getInstance(): MedianAdService {
    if (!MedianAdService.instance) {
      MedianAdService.instance = new MedianAdService();
    }
    return MedianAdService.instance;
  }

  private checkAvailability(): void {
    // Median JS Bridge is available when running inside Median native app
    this.isMedianAvailable = typeof window !== 'undefined' && !!window.median?.admob;
    console.log('Median AdMob available:', this.isMedianAvailable);
  }

  /**
   * Check if Median ads are available
   */
  public isAvailable(): boolean {
    // Re-check in case it became available after initial load
    if (!this.isMedianAvailable) {
      this.checkAvailability();
    }
    return this.isMedianAvailable;
  }

  /**
   * Show interstitial ad if one is ready
   * Use this when user taps mining button or support button
   */
  public showInterstitial(): boolean {
    if (!this.isAvailable()) {
      console.log('Median not available, skipping interstitial ad');
      return false;
    }

    try {
      window.median?.admob?.showInterstitialIfReady();
      console.log('Interstitial ad triggered');
      return true;
    } catch (error) {
      console.error('Failed to show interstitial ad:', error);
      return false;
    }
  }

  /**
   * Show interstitial ad on next page load
   */
  public showInterstitialOnNextPage(): boolean {
    if (!this.isAvailable()) {
      return false;
    }

    try {
      window.median?.admob?.showInterstitialOnNextPageLoadIfReady();
      return true;
    } catch (error) {
      console.error('Failed to schedule interstitial ad:', error);
      return false;
    }
  }

  /**
   * Enable banner ads (shown at bottom of screen)
   */
  public enableBanner(): boolean {
    if (!this.isAvailable()) {
      console.log('Median not available, skipping banner enable');
      return false;
    }

    try {
      window.median?.admob?.banner.enable();
      console.log('Banner ad enabled');
      return true;
    } catch (error) {
      console.error('Failed to enable banner ad:', error);
      return false;
    }
  }

  /**
   * Disable banner ads
   */
  public disableBanner(): boolean {
    if (!this.isAvailable()) {
      return false;
    }

    try {
      window.median?.admob?.banner.disable();
      console.log('Banner ad disabled');
      return true;
    } catch (error) {
      console.error('Failed to disable banner ad:', error);
      return false;
    }
  }

  /**
   * Request iOS tracking permission (IDFA)
   */
  public async requestTracking(): Promise<string> {
    if (!this.isAvailable()) {
      return 'unavailable';
    }

    try {
      const result = await window.median?.admob?.request.tracking();
      return result?.status || 'unknown';
    } catch (error) {
      console.error('Failed to request tracking:', error);
      return 'error';
    }
  }

  /**
   * Request GDPR consent
   */
  public async requestConsent(): Promise<boolean> {
    if (!this.isAvailable()) {
      return false;
    }

    try {
      const result = await window.median?.admob?.request.consent();
      return result?.success || false;
    } catch (error) {
      console.error('Failed to request consent:', error);
      return false;
    }
  }
}

export const medianAdService = MedianAdService.getInstance();
