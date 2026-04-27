import { useEffect } from "react";

interface ReferralSuccessAnimationProps {
  show: boolean;
  onComplete?: () => void;
}

export const ReferralSuccessAnimation = ({ show, onComplete }: ReferralSuccessAnimationProps) => {
  useEffect(() => {
    if (show) {
      // Complete animation after brief display
      const timer = setTimeout(() => {
        if (onComplete) onComplete();
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [show, onComplete]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50">
      <div className="bg-gradient-to-r from-primary to-primary-bright text-white px-8 py-6 rounded-xl shadow-lg text-center max-w-sm mx-4">
        <div className="text-4xl mb-3">🎊</div>
        <div className="text-xl font-bold mb-2">+5% Referral Boost</div>
        <div className="text-sm opacity-90">New teammate joined!</div>
        <div className="text-sm opacity-90 mt-1">Your earning rate increased</div>
      </div>
    </div>
  );
};