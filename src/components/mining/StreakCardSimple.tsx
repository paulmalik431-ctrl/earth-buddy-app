import { memo, useState, useEffect } from 'react';
import { Flame, ChevronRight, Shield, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';

interface StreakCardSimpleProps {
  streak: number;
  bestStreak?: number;
  isBroken?: boolean;
  canRecover?: boolean;
  onRecover?: () => void;
  isLoading?: boolean;
  className?: string;
}

const MILESTONES = [7, 30, 100, 365, 730];

const getMilestoneInfo = (s: number) => {
  const next = MILESTONES.find(m => m > s) || 730;
  const prev = [...MILESTONES].reverse().find(m => m <= s) || 0;
  const progress = prev === 0 ? (s / next) * 100 : ((s - prev) / (next - prev)) * 100;
  return { next, progress: Math.min(100, progress), daysToNext: next - s };
};

const getBadge = (s: number) => {
  if (s >= 730) return { emoji: '👑', label: 'Champion', color: 'text-yellow-400' };
  if (s >= 365) return { emoji: '🏆', label: 'Legend', color: 'text-yellow-500' };
  if (s >= 100) return { emoji: '🥇', label: 'Gold', color: 'text-amber-400' };
  if (s >= 30)  return { emoji: '🥈', label: 'Silver', color: 'text-gray-300' };
  if (s >= 7)   return { emoji: '🥉', label: 'Bronze', color: 'text-amber-600' };
  return null;
};

const getMilestoneMessage = (streak: number, daysToNext: number, nextMilestone: number) => {
  if (daysToNext <= 1) return `🎯 Tomorrow you hit ${nextMilestone} days!`;
  if (daysToNext <= 3) return `🔥 Just ${daysToNext} days to ${nextMilestone}-day milestone!`;
  if (daysToNext <= 7 && nextMilestone >= 30) return `💪 ${daysToNext} days to ${nextMilestone}-day milestone`;
  return null;
};

export const StreakCardSimple = memo(({
  streak,
  bestStreak,
  isBroken = false,
  canRecover = false,
  onRecover,
  isLoading = false,
  className,
}: StreakCardSimpleProps) => {
  const { next, progress, daysToNext } = getMilestoneInfo(streak);
  const badge = getBadge(streak);
  const active = streak > 0;
  const milestoneMsg = getMilestoneMessage(streak, daysToNext, next);

  if (isLoading) {
    return (
      <div className={cn('card-premium p-4', className)}>
        <div className="flex items-center gap-3">
          <Skeleton className="w-12 h-12 rounded-xl flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-2 w-full" />
          </div>
        </div>
      </div>
    );
  }

  // Broken streak with recovery option
  if (isBroken && canRecover) {
    return (
      <div className={cn('card-premium p-4 border-warning/30', className)}>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-warning/15 flex items-center justify-center flex-shrink-0">
            <Shield className="w-6 h-6 text-warning" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-bold text-warning">Streak at risk!</span>
            </div>
            <p className="text-[11px] text-muted-foreground mb-2">
              Don't lose your progress. Watch an ad to recover.
            </p>
            <button
              onClick={onRecover}
              className="px-3 py-1.5 rounded-lg bg-warning/15 text-warning text-xs font-semibold border border-warning/25 active:scale-95 transition-transform"
            >
              🛡️ Recover Streak
            </button>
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
          'w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 relative',
          active ? 'bg-warning/12' : 'bg-muted'
        )}>
          <Flame
            className={cn('w-6 h-6', active ? 'text-warning icon-glow' : 'text-muted-foreground/40')}
            strokeWidth={2}
            fill={active ? 'currentColor' : 'none'}
          />
          {badge && (
            <span className="absolute -top-1 -right-1 text-xs">{badge.emoji}</span>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <span className={cn(
                'text-xl font-bold tabular-nums',
                active ? 'text-warning' : 'text-muted-foreground'
              )}>
                {streak}
              </span>
              <span className="text-sm font-medium text-foreground">day streak</span>
            </div>
            <div className="flex items-center gap-1.5">
              {bestStreak != null && bestStreak > 0 && (
                <span className="text-[10px] text-muted-foreground">
                  Best: {bestStreak}
                </span>
              )}
              <span className="text-[11px] text-muted-foreground font-medium">
                {daysToNext} to {next}
              </span>
            </div>
          </div>

          <Progress value={progress} className="h-1.5 mb-1" />

          {/* Milestone proximity message */}
          {milestoneMsg && (
            <p className="text-[10px] font-medium text-primary mt-1">{milestoneMsg}</p>
          )}
        </div>
      </div>

      {/* Milestone badges row */}
      {streak > 0 && (
        <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-border/30">
          {MILESTONES.map(m => (
            <div
              key={m}
              className={cn(
                'flex-1 text-center py-1 rounded-md text-[10px] font-semibold transition-colors',
                streak >= m
                  ? 'bg-primary/12 text-primary'
                  : 'bg-muted/50 text-muted-foreground/40'
              )}
            >
              {m}d
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

StreakCardSimple.displayName = 'StreakCardSimple';
