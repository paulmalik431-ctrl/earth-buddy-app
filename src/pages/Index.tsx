import { useEffect } from "react";
import { PiHeader } from "@/components/PiHeader";
import { markStartup } from "@/lib/startupProfiler";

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
  // Mark when Index component starts rendering
  markStartup('index_page_render');

  // SEO setup - DEFERRED to not block first paint
  useEffect(() => {
    // Use requestIdleCallback for non-critical SEO work
    const setupSEO = () => {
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
    };

    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(setupSEO, { timeout: 2000 });
    } else {
      setTimeout(setupSEO, 100);
    }

    // Preload commonly visited pages MUCH later
    const preloadTimer = setTimeout(() => {
      if ('requestIdleCallback' in window) {
        (window as any).requestIdleCallback(() => {
          import("./Wallet");
          import("./Profile");
        }, { timeout: 5000 });
      }
    }, 3000);
    
    return () => clearTimeout(preloadTimer);
  }, []);

  return <PiHeader />;
};

export default IndexContent;
