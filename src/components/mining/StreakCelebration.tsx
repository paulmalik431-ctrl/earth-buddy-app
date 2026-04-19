import { useEffect } from 'react';
import { cn } from '@/lib/utils';

interface StreakCelebrationProps {
  show: boolean;
  streakDays: number;
  onComplete?: () => void;
}

const getMilestone = (days: number) => {
  if (days >= 365) return {
    emoji: '👑', label: 'LEGEND',
    color: 'from-yellow-400 to-amber-500',
    sub: 'One full year of mining!', shield: true
  };
  if (days >= 100) return {
    emoji: '🏆', label: 'CENTURY',
    color: 'from-amber-400 to-yellow-500',
    sub: '100 days strong!', shield: true
  };
  if (days >= 30) return {
    emoji: '🥇', label: 'GOLD',
    color: 'from-yellow-500 to-amber-600',
    sub: 'One month streak!', shield: true
  };
  if (days >= 7) return {
    emoji: '🔥', label: 'WEEKLY',
    color: 'from-orange-400 to-red-500',
    sub: 'One week streak!', shield: true
  };
  return {
    emoji: '⚡', label: 'STREAK',
    color: 'from-primary to-emerald-400',
    sub: 'Keep it up!', shield: false
  };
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
      () => onComplete?.(), isMilestone ? 3000 : 1800
    );
    return () => clearTimeout(t);
  }, [show, isMilestone, onComplete]);

  if (!show) return null;

  const m = getMilestone(streakDays);

  return (
    <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50 px-6">
      <div
        className={cn(
          "bg-gradient-to-br text-white px-8 py-7 rounded-3xl shadow-2xl text-center max-w-sm w-full",
          m.color,
          isMilestone && "animate-scale-in"
        )}
      >
        <div className={cn("text-6xl mb-3", isMilestone && "animate-bounce")}>
          {m.emoji}
        </div>
        {isMilestone ? (
          <>
            <div className="text-xs font-black tracking-[0.3em] opacity-90 mb-2">
              {m.label} MILESTONE
            </div>
            <div className="text-5xl font-black mb-2 tabular-nums">
              {streakDays} Days
            </div>
            <p className="text-sm font-medium opacity-95 mb-3">{m.sub}</p>
            {m.shield && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-sm text-xs font-bold">
                🛡️ Streak Shield earned!
              </div>
            )}
          </>
        ) : (
          <>
            <div className="text-3xl font-bold mb-1">
              {streakDays} Day{streakDays !== 1 ? 's' : ''}!
            </div>
            <div className="text-sm font-medium opacity-90">
              Streak updated — keep mining!
            </div>
          </>
        )}
      </div>
    </div>
  );
};
