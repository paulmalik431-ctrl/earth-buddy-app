import { useEffect } from 'react';
import { cn } from '@/lib/utils';

interface StreakCelebrationProps {
  show: boolean;
  streakDays: number;
  onComplete?: () => void;
}

const getMilestoneData = (days: number) => {
  if (days >= 365) return { emoji: '👑', label: 'LEGEND', color: 'from-yellow-400 to-amber-500', sub: 'One full year of mining!' };
  if (days >= 100) return { emoji: '🏆', label: 'CENTURY', color: 'from-amber-400 to-yellow-500', sub: '100 days strong!' };
  if (days >= 30)  return { emoji: '🥇', label: 'GOLD',   color: 'from-yellow-500 to-amber-600', sub: 'One month streak!' };
  if (days >= 7)   return { emoji: '🔥', label: 'WEEKLY', color: 'from-orange-400 to-red-500',   sub: 'One week streak!' };
  return { emoji: '⚡', label: 'STREAK', color: 'from-primary to-emerald-400', sub: 'Keep it up!' };
};

export const StreakCelebration = ({ show, streakDays, onComplete }: StreakCelebrationProps) => {
  const isMilestone = [7, 14, 30, 60, 100, 200, 365, 730].includes(streakDays);

  useEffect(() => {
    if (!show) return;
    if (navigator.vibrate) {
      navigator.vibrate(isMilestone ? [100, 50, 100, 50, 200] : [100, 50, 100]);
    }
    const t = setTimeout(() => onComplete?.(), isMilestone ? 3000 : 2000);
    return () => clearTimeout(t);
  }, [show, isMilestone, onComplete]);

  if (!show) return null;

  const m = getMilestoneData(streakDays);

  return (
    <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50 px-6">
      <div
        className={cn(
          "bg-gradient-to-br text-white px-8 py-8 rounded-3xl shadow-2xl text-center max-w-sm",
          m.color,
          isMilestone ? "animate-scale-in" : "animate-fade-in"
        )}
      >
        <div className={cn("mb-3", isMilestone ? "text-7xl" : "text-5xl")}>
          {m.emoji}
        </div>
        {isMilestone ? (
          <>
            <div className="text-xs font-black tracking-[0.3em] mb-2 opacity-90">
              {m.label} MILESTONE
            </div>
            <div className="text-4xl font-black mb-2">{streakDays} Days</div>
            <div className="text-sm font-medium opacity-90">{m.sub}</div>
            {[7, 30, 100, 200, 365].includes(streakDays) && (
              <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-sm">
                <span className="text-xs font-bold">🛡️ +1 Streak Shield earned!</span>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="text-3xl font-bold mb-1">
              {streakDays} Day{streakDays !== 1 ? 's' : ''}!
            </div>
            <div className="text-sm font-medium opacity-90">Streak updated</div>
          </>
        )}
      </div>
    </div>
  );
};
