import { useEffect } from "react";

interface RewardAnimationProps {
  show: boolean;
  amount: number;
  onComplete?: () => void;
}

export const RewardAnimation = ({ show, amount, onComplete }: RewardAnimationProps) => {
  useEffect(() => {
    if (show) {
      // Trigger vibration on mobile
      if (navigator.vibrate) {
        navigator.vibrate(200);
      }

      // Complete animation after brief display
      const timer = setTimeout(() => {
        if (onComplete) onComplete();
      }, 1500);

      return () => clearTimeout(timer);
    }
  }, [show, onComplete]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50">
      <div className="bg-gradient-to-r from-primary to-primary-bright text-white px-6 py-4 rounded-xl shadow-lg text-center">
        <div className="text-2xl mb-1">🎉</div>
        <div className="text-lg font-bold">+{amount.toFixed(6)} EcoPoints</div>
        <div className="text-sm opacity-90">earned successfully!</div>
      </div>
    </div>
  );
};