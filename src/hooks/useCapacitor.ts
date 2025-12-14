/**
 * Platform detection hook
 * Works with both Median.co and web environments
 */
import { useEffect, useState } from 'react';

// Detect platform from user agent
const detectPlatform = (): string => {
  if (typeof window === 'undefined') return 'web';
  
  const ua = navigator.userAgent.toLowerCase();
  
  // Check for Median.co native wrapper
  if ((window as any).median) {
    if (ua.includes('android')) return 'android';
    if (ua.includes('iphone') || ua.includes('ipad')) return 'ios';
  }
  
  return 'web';
};

const isNativePlatform = (): boolean => {
  if (typeof window === 'undefined') return false;
  // Median.co injects a 'median' object in native apps
  return !!(window as any).median;
};

export const useCapacitor = () => {
  const [isNative, setIsNative] = useState(false);
  const [platform, setPlatform] = useState<string>('web');

  useEffect(() => {
    setIsNative(isNativePlatform());
    setPlatform(detectPlatform());
  }, []);

  return {
    isNative,
    platform,
    isAndroid: platform === 'android',
    isIOS: platform === 'ios',
    isWeb: platform === 'web'
  };
};