/**
 * StreakCardSimple - Dead simple streak display
 * 
 * Shows current streak from server, no caching, no complex states.
 */

import { memo } from 'react';
import { Flame, Award, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';

interface StreakCardSimpleProps {
  streak: number;
  isLoading?: boolean;
  className?: string;
}

// Milestone badges
const MILESTONES = [3, 7, 14, 30, 60, 100, 200, 365, 400, 500, 730];

const getMilestoneInfo = (currentStreak: number) => {
  const next = MILESTONES.find(m => m > currentStreak) || 730;
  const prev = [...MILESTONES].reverse().find(m => m <= currentStreak) || 0;
  const progress = prev === 0 
    ? (currentStreak / next) * 100 
    : ((currentStreak - prev) / (next - prev)) * 100;
  const daysToNext = next - currentStreak;
  
  return { next, progress: Math.min(100, progress), daysToNext };
};

const getBadgeForStreak = (streak: number) => {
  if (streak >= 730) return { emoji: '👑', label: 'Champion', color: 'text-yellow-500' };
  if (streak >= 500) return { emoji: '💫', label: 'Superstar', color: 'text-purple-500' };
  if (streak >= 365) return { emoji: '🏆', label: 'Legend', color: 'text-yellow-500' };
  if (streak >= 200) return { emoji: '💎', label: 'Diamond', color: 'text-cyan-500' };
  if (streak >= 100) return { emoji: '🥇', label: 'Gold', color: 'text-yellow-500' };
  if (streak >= 60) return { emoji: '🥈', label: 'Silver', color: 'text-gray-400' };
  if (streak >= 30) return { emoji: '🥉', label: 'Bronze', color: 'text-orange-500' };
  if (streak >= 14) return { emoji: '⭐', label: 'Rising', color: 'text-primary' };
  if (streak >= 7) return { emoji: '🌟', label: 'Starter', color: 'text-primary' };
  if (streak >= 3) return { emoji: '✨', label: 'Beginner', color: 'text-muted-foreground' };
  return null;
};

export const StreakCardSimple = memo(({
  streak,
  isLoading = false,
  className,
}: StreakCardSimpleProps) => {
  const { next, progress, daysToNext } = getMilestoneInfo(streak);
  const badge = getBadgeForStreak(streak);
  const isActive = streak > 0;

  if (isLoading) {
    return (
      <div className={cn('card-premium p-3', className)}>
        <div className="flex items-center gap-3">
          <Skeleton className="w-10 h-10 rounded-full flex-shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-6 w-14" />
            <Skeleton className="h-1 w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'w-full rounded-md border border-border/50 bg-card p-2.5',
        className
      )}
    >
      <div className="flex items-center gap-2.5">
        {/* Flame Icon - Compact */}
        <div className={cn(
          'relative w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
          isActive 
            ? 'bg-warning/10' 
            : 'bg-muted/50'
        )}>
          <Flame 
            className={cn(
              'w-4 h-4 transition-colors',
              isActive ? 'text-warning' : 'text-muted-foreground/40'
            )} 
            fill={isActive ? 'currentColor' : 'none'}
          />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Header row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="font-medium text-xs text-foreground">Daily Streak</span>
              {badge && (
                <span className={cn('text-[10px] px-1 py-0.5 rounded bg-muted', badge.color)}>
                  {badge.emoji}
                </span>
              )}
            </div>
            <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
              <Award className="w-3 h-3" />
              {daysToNext}→{next}
            </span>
          </div>

          {/* Progress inline */}
          <div className="flex items-center gap-2 mt-1">
            <span className={cn(
              'text-sm font-bold tabular-nums',
              isActive ? 'text-warning' : 'text-muted-foreground'
            )}>
              {streak} days
            </span>
            <div className="flex-1">
              <Progress value={progress} className="h-1" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

StreakCardSimple.displayName = 'StreakCardSimple';
