import { useEffect } from "react";
import ecoLogo from "@/assets/eco-logo.png";

interface SplashScreenProps {
  onComplete: () => void;
}

const SplashScreen = ({ onComplete }: SplashScreenProps) => {
  useEffect(() => {
    const timer = setTimeout(onComplete, 2000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background animate-fade-in"
    >
      <img
        src={ecoLogo}
        alt="Eco App"
        className="w-32 h-32 object-contain animate-scale-in"
      />
      <h1 className="mt-4 text-2xl font-semibold text-foreground animate-fade-in">
        Eco App
      </h1>
      <div className="mt-8 flex space-x-1.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-primary animate-pulse"
            style={{ animationDelay: `${i * 200}ms` }}
          />
        ))}
      </div>
    </div>
  );
};

export default SplashScreen;
