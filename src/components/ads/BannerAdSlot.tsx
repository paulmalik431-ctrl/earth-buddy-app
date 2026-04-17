import { useEffect, useState, useRef } from 'react';
import { admobService } from '@/services/admobService';

interface BannerAdSlotProps {
  className?: string;
}

/**
 * Banner Ad Slot Component
 * Reserves space and shows banner ad above bottom nav
 * - Collapses when no ad is loaded (no empty space)
 * - Only initializes once per mount
 */
export const BannerAdSlot = ({ className = '' }: BannerAdSlotProps) => {
  const [isAdLoaded, setIsAdLoaded] = useState(false);
  const [isDevMode, setIsDevMode] = useState(false);
  const initRef = useRef(false);

  useEffect(() => {
    const checkDevMode = () => {
      const hostname = window.location.hostname;
      const ua = (navigator.userAgent || '').toLowerCase();
      const isWrapper = ua.includes('median') || ua.includes('gonative');
      return hostname === 'localhost' ||
             hostname === '127.0.0.1' ||
             ((hostname.includes('lovableproject.com') ||
               hostname.includes('lovable.app')) && !isWrapper);
    };

    const isDev = checkDevMode();
    setIsDevMode(isDev);
    if (isDev) return;

    if (initRef.current) return;
    initRef.current = true;

    let mounted = true;

    const initBanner = async () => {
      try {
        await admobService.initialize();
        if (!mounted) return;          // navigated away during init
        await admobService.showBannerAd();
        if (!mounted) {
          admobService.hideBannerAd(); // clean up the ad that appeared after unmount
          return;
        }
        setIsAdLoaded(true);
      } catch (err) {
        console.log('[BannerAdSlot] Banner init failed:', err);
      }
    };

    const timeout = setTimeout(initBanner, 2000);

    return () => {
      mounted = false;
      clearTimeout(timeout);
      admobService.hideBannerAd();
    };
  }, []);

  // In dev mode or no ad loaded, render nothing (no empty space)
  if (isDevMode || !isAdLoaded) {
    return null;
  }

  // Reserve space for banner (standard banner height is 50-60px)
  return (
    <div 
      className={`w-full bg-background ${className}`}
      style={{ 
        minHeight: '60px',
      }}
      aria-hidden="true"
    >
      {/* Banner is rendered by native SDK - this just reserves space */}
    </div>
  );
};
