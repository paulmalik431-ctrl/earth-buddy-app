import { useEffect, useState } from 'react';
import { admobService } from '@/services/admobService';

interface BannerAdSlotProps {
  className?: string;
}

/**
 * Banner Ad Slot Component
 * Reserves space and shows banner ad above bottom nav
 */
export const BannerAdSlot = ({ className = '' }: BannerAdSlotProps) => {
  const [isAdLoaded, setIsAdLoaded] = useState(false);
  const [isDevMode, setIsDevMode] = useState(false);

  useEffect(() => {
    const checkDevMode = () => {
      const hostname = window.location.hostname;
      const ua = (navigator.userAgent || '').toLowerCase();
      const isWrapper = ua.includes('median') || ua.includes('gonative');

      return hostname === 'localhost' || 
             hostname === '127.0.0.1' ||
             (hostname.includes('lovableproject.com') && !isWrapper);
    };
    
    setIsDevMode(checkDevMode());
    
    // Initialize and show banner
    const initBanner = async () => {
      await admobService.initialize();
      await admobService.showBannerAd();
      setIsAdLoaded(true);
    };

    initBanner();

    return () => {
      admobService.hideBannerAd();
    };
  }, []);

  // In dev mode, don't show placeholder
  if (isDevMode) {
    return null;
  }

  // Reserve space for banner (standard banner height is 50-60px)
  return (
    <div 
      className={`w-full transition-all duration-200 ${className}`}
      style={{ 
        minHeight: isAdLoaded ? '60px' : '0px',
        opacity: isAdLoaded ? 1 : 0 
      }}
      aria-hidden="true"
    >
      {/* Banner is rendered by native SDK - this just reserves space */}
    </div>
  );
};
