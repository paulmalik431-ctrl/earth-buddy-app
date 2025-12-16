import { useEffect, useState } from "react";
import ecoLogo from "@/assets/eco-logo.png";

interface SplashScreenProps {
  onComplete: () => void;
}

const SplashScreen = ({ onComplete }: SplashScreenProps) => {
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    // Only show splash on first visit per session
    const hasSeenSplash = sessionStorage.getItem("splash-shown");
    
    if (hasSeenSplash) {
      onComplete();
      return;
    }

    // Quick 800ms splash, then fade out
    const fadeTimer = setTimeout(() => setFadeOut(true), 600);
    const completeTimer = setTimeout(() => {
      sessionStorage.setItem("splash-shown", "true");
      onComplete();
    }, 800);
    
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-background transition-opacity duration-200 ${
        fadeOut ? "opacity-0" : "opacity-100"
      }`}
    >
      <img
        src={ecoLogo}
        alt="Eco App"
        className="w-28 h-28 object-contain"
      />
      <h1 className="mt-3 text-xl font-semibold text-foreground">
        Eco App
      </h1>
    </div>
  );
};

export default SplashScreen;
