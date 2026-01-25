import { useEffect } from "react";
import { PiHeader } from "@/components/PiHeader";

/**
 * Index/Home Page - Renders instantly with no loading states
 * Note: PiHeader already includes BottomNav and BannerAdSlot
 */
const IndexContent = () => {
  // Deferred SEO setup
  useEffect(() => {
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
    };

    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(setupSEO, { timeout: 2000 });
    } else {
      setTimeout(setupSEO, 100);
    }
  }, []);

  return <PiHeader />;
};

export default IndexContent;
