import { useEffect } from "react";

interface StreakCelebrationProps {
  show: boolean;
  streakDays: number;
  onComplete?: () => void;
}

export const StreakCelebration = ({ show, streakDays, onComplete }: StreakCelebrationProps) => {
  useEffect(() => {
    if (show) {
      // Vibrate on mobile
      if (navigator.vibrate) {
        navigator.vibrate([100, 50, 100]);
      }

      // Complete after short display
      const timer = setTimeout(() => {
        onComplete?.();
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [show, onComplete]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50">
      {/* Simple celebration card */}
      <div className="bg-gradient-to-br from-orange-500 to-yellow-500 text-white px-8 py-6 rounded-2xl shadow-lg text-center">
        <div className="text-4xl mb-2">🔥</div>
        <div className="text-3xl font-bold mb-1">
          {streakDays} Day{streakDays !== 1 ? 's' : ''}!
        </div>
        <div className="text-base font-medium opacity-90">Streak Updated</div>
        <div className="text-sm opacity-75 mt-1">Keep mining daily!</div>
      </div>
    </div>
  );
};