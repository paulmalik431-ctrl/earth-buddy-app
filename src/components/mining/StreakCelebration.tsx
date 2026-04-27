import { useEffect } from 'react';
import { cn } from '@/lib/utils';

interface StreakCelebrationProps {
  show: boolean;
  streakDays: number;
  onComplete?: () => void;
}

const getMilestone = (days: number) => {
  if (days >= 365) return { emoji: '👑', label: 'LEGEND',
    color: 'from-yellow-400 to-amber-500',
    sub: 'Redemption unlocked! 🎉', shield: true };
  if (days >= 100) return { emoji: '🏆', label: 'CENTURY',
    color: 'from-amber-400 to-yellow-500',
    sub: '100 days strong!', shield: true };
  if (days >= 30) return { emoji: '🥇', label: 'GOLD',
    color: 'from-yellow-500 to-amber-600',
    sub: 'One month streak!', shield: true };
  if (days >= 7) return { emoji: '🔥', label: 'WEEKLY',
    color: 'from-orange-400 to-red-500',
    sub: 'One week streak!', shield: true };
  return { emoji: '⚡', label: 'STREAK',
    color: 'from-primary to-emerald-400',
    sub: 'Keep earning daily!', shield: false };
};

export const StreakCelebration = ({
  show, streakDays, onComplete
}: StreakCelebrationProps) => {
  const isMilestone = [7, 14, 30, 60, 100, 200, 365, 730].includes(streakDays);

  useEffect(() => {
    if (!show) return;
    if (navigator.vibrate) {
      navigator.vibrate(
        isMilestone ? [100, 50, 100, 50, 200] : [100, 50, 100]
      );
    }
    const t = setTimeout(
      () => onComplete?.(),
      isMilestone ? 3000 : 1800
    );
    return () => clearTimeout(t);
  }, [show, isMilestone, onComplete]);

  if (!show) return null;
  const m = getMilestone(streakDays);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
      <div
        className={cn(
          'bg-gradient-to-br text-white px-8 py-6 rounded-2xl shadow-2xl text-center max-w-xs animate-scale-in',
          m.color
        )}
      >
        <div className="text-5xl mb-3 animate-bounce">{m.emoji}</div>
        {isMilestone ? (
          <>
            <div className="text-xs font-bold uppercase tracking-[0.2em] opacity-90 mb-1">
              {m.label} MILESTONE
            </div>
            <div className="text-4xl font-bold mb-1 tabular-nums">
              {streakDays} Days
            </div>
            <div className="text-sm opacity-90">{m.sub}</div>
            {m.shield && (
              <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-semibold">
                🛡️ Streak Shield earned!
              </div>
            )}
          </>
        ) : (
          <>
            <div className="text-3xl font-bold mb-1 tabular-nums">
              {streakDays} Day{streakDays !== 1 ? 's' : ''}!
            </div>
            <div className="text-sm opacity-90">Keep earning daily!</div>
          </>
        )}
      </div>
    </div>
  );
};
