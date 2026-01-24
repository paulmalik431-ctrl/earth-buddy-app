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
      <div className={cn('card-premium p-4', className)}>
        <div className="flex items-start gap-4">
          <Skeleton className="w-12 h-12 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-1.5 w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'w-full card-premium p-4',
        'transition-all duration-200',
        className
      )}
    >
      <div className="flex items-start gap-4">
        {/* Flame Icon */}
        <div className={cn(
          'relative w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0',
          isActive 
            ? 'bg-gradient-to-br from-orange-500/20 to-yellow-500/10' 
            : 'bg-muted'
        )}>
          <Flame 
            className={cn(
              'w-7 h-7 transition-all',
              isActive 
                ? 'text-orange-500 drop-shadow-[0_0_8px_rgba(251,146,60,0.6)]' 
                : 'text-muted-foreground/40'
            )} 
            fill={isActive ? 'currentColor' : 'none'}
          />
          {/* Streak number badge */}
          <div className={cn(
            'absolute -bottom-1 -right-1 min-w-[22px] h-[22px] px-1',
            'rounded-full text-[11px] font-bold',
            'flex items-center justify-center',
            isActive 
              ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30' 
              : 'bg-muted-foreground/20 text-muted-foreground'
          )}>
            {streak}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Header row */}
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">Daily Streak</span>
              {badge && (
                <span className={cn('text-xs px-2 py-0.5 rounded-full bg-primary/10', badge.color)}>
                  {badge.emoji} {badge.label}
                </span>
              )}
            </div>
          </div>

          {/* Main value */}
          <div className="flex items-baseline gap-1 mb-2">
            <span className={cn(
              'text-3xl font-bold tabular-nums',
              isActive ? 'text-orange-500' : 'text-muted-foreground'
            )}>
              {streak}
            </span>
            <span className="text-sm text-muted-foreground">days</span>
          </div>

          {/* Progress to next milestone */}
          <div className="space-y-1.5">
            <Progress value={progress} className="h-1.5" />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{isActive ? 'Keep it going!' : 'Start mining to begin'}</span>
              <span className="flex items-center gap-1">
                <Award className="w-3 h-3" />
                {daysToNext} to {next}-day
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

StreakCardSimple.displayName = 'StreakCardSimple';
