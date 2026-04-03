import { memo } from 'react';
import { Flame, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';

interface StreakCardSimpleProps {
  streak: number;
  isLoading?: boolean;
  className?: string;
}

const MILESTONES = [3, 7, 14, 30, 60, 100, 200, 365, 500, 730];

const getMilestoneInfo = (s: number) => {
  const next = MILESTONES.find(m => m > s) || 730;
  const prev = [...MILESTONES].reverse().find(m => m <= s) || 0;
  const progress = prev === 0 ? (s / next) * 100 : ((s - prev) / (next - prev)) * 100;
  return { next, progress: Math.min(100, progress), daysToNext: next - s };
};

const getBadge = (s: number) => {
  if (s >= 730) return { emoji: '👑', label: 'Champion' };
  if (s >= 365) return { emoji: '🏆', label: 'Legend' };
  if (s >= 100) return { emoji: '🥇', label: 'Gold' };
  if (s >= 30)  return { emoji: '🥉', label: 'Bronze' };
  if (s >= 7)   return { emoji: '⭐', label: 'Starter' };
  if (s >= 3)   return { emoji: '✨', label: 'New' };
  return null;
};

export const StreakCardSimple = memo(({ streak, isLoading = false, className }: StreakCardSimpleProps) => {
  const { next, progress, daysToNext } = getMilestoneInfo(streak);
  const badge = getBadge(streak);
  const active = streak > 0;

  if (isLoading) {
    return (
      <div className={cn('card-premium p-4', className)}>
        <div className="flex items-center gap-3">
          <Skeleton className="w-11 h-11 rounded-xl flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-2 w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('card-premium p-4', className)}>
      <div className="flex items-center gap-3">
        {/* Flame icon container */}
        <div className={cn(
          'w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0',
          active ? 'bg-warning/12' : 'bg-muted'
        )}>
          <Flame
            className={cn('w-6 h-6', active ? 'text-warning icon-glow' : 'text-muted-foreground/40')}
            strokeWidth={2}
            fill={active ? 'currentColor' : 'none'}
          />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2">
              <span className={cn(
                'text-lg font-bold tabular-nums',
                active ? 'text-warning' : 'text-muted-foreground'
              )}>
                {streak}
              </span>
              <span className="text-sm font-medium text-foreground">day streak</span>
              {badge && <span className="text-sm">{badge.emoji}</span>}
            </div>
            <span className="text-[11px] text-muted-foreground font-medium">
              {daysToNext} to {next}
            </span>
          </div>
          <Progress value={progress} className="h-1.5" />
        </div>
      </div>
    </div>
  );
});

StreakCardSimple.displayName = 'StreakCardSimple';
