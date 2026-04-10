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
    // Check if we're in dev mode
    const checkDevMode = () => {
      const hostname = window.location.hostname;
      const ua = (navigator.userAgent || '').toLowerCase();
      const isWrapper = ua.includes('median') || ua.includes('gonative');

      return hostname === 'localhost' || 
             hostname === '127.0.0.1' ||
             ((hostname.includes('lovableproject.com') || hostname.includes('lovable.app')) && !isWrapper);
    };
    
    const isDev = checkDevMode();
    setIsDevMode(isDev);
    
    // Don't init in dev mode
    if (isDev) return;
    
    // Only initialize once
    if (initRef.current) return;
    initRef.current = true;
    
    // Initialize and show banner with delay to not block UI
    const initBanner = async () => {
      try {
        await admobService.initialize();
        await admobService.showBannerAd();
        setIsAdLoaded(true);
      } catch (err) {
        console.log('[BannerAdSlot] Banner init failed:', err);
        setIsAdLoaded(false);
      }
    };

    // Defer banner load to not block initial render
    const timeout = setTimeout(initBanner, 2000);

    return () => {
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
