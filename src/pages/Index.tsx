import { useEffect } from "react";
import { PiHeader } from "@/components/PiHeader";

/**
 * Index/Home Page
 * 
 * The PiHeader component contains the full home screen layout including:
 * - Balance card
 * - Mining ring
 * - Quick actions
 * - Streak card
 * - Support button
 * - Featured project card
 * - Bottom navigation
 * 
 * No additional content is rendered here to avoid empty space issues.
 */
const IndexContent = () => {
  // SEO setup
  useEffect(() => {
    document.title = "ECOIN - Mine Climate Action Rewards | Eco App";
    const desc = "Mine ECOIN rewards by supporting climate action. Track your streak, boost your rate, and make a difference.";
    
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', desc);
    
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', `${window.location.origin}/home`);

    // Preload commonly visited pages after initial render
    const preloadTimer = setTimeout(() => {
      if ('requestIdleCallback' in window) {
        (window as any).requestIdleCallback(() => {
          import("./Wallet");
          import("./Profile");
          import("./Team");
          import("./Settings");
        }, { timeout: 5000 });
      } else {
        import("./Wallet");
        import("./Profile");
      }
    }, 100);
    
    return () => clearTimeout(preloadTimer);
  }, []);

  return <PiHeader />;
};

export default IndexContent;
