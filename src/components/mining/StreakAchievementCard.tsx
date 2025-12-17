import { memo, useState } from 'react';
import { Flame, Award, ChevronRight, Snowflake, AlertTriangle, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { StreakDetailSheet } from './StreakDetailSheet';

// Milestone badges
const MILESTONES = [3, 7, 14, 30, 60, 100, 200, 365, 400, 500, 730];

export interface StreakData {
  miningStreak: number;
  miningStreakBest: number;
  impactStreak: number;
  impactStreakBest: number;
  streakStatus: 'full' | 'at_risk' | 'broken';
  freezesAvailable: number;
  nextMilestone: number;
  daysToNextMilestone: number;
  currentBoost: number;
  canRecover: boolean;
  recoveryExpiresIn?: number;
}

interface StreakAchievementCardProps {
  streakData: StreakData;
  onCheckin?: () => Promise<boolean | void>;
  onRecover?: () => Promise<boolean | void>;
  isLoading?: boolean;
  className?: string;
}

const getMilestoneInfo = (currentStreak: number) => {
  const next = MILESTONES.find(m => m > currentStreak) || currentStreak + 100;
  const prev = [...MILESTONES].reverse().find(m => m <= currentStreak) || 0;
  const progress = prev === 0 
    ? (currentStreak / next) * 100 
    : ((currentStreak - prev) / (next - prev)) * 100;
  const daysToNext = next - currentStreak;
  
  return { next, prev, progress: Math.min(100, progress), daysToNext };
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

export const StreakAchievementCard = memo(({
  streakData,
  onCheckin,
  onRecover,
  isLoading = false,
  className,
}: StreakAchievementCardProps) => {
  const [showDetail, setShowDetail] = useState(false);
  
  // Guard against undefined streakData
  const safeStreakData = streakData ?? {
    miningStreak: 0,
    miningStreakBest: 0,
    impactStreak: 0,
    impactStreakBest: 0,
    streakStatus: 'full' as const,
    freezesAvailable: 0,
    nextMilestone: 3,
    daysToNextMilestone: 3,
    currentBoost: 0,
    canRecover: false,
  };
  
  const { miningStreak, streakStatus, freezesAvailable, nextMilestone, daysToNextMilestone, currentBoost, canRecover, recoveryExpiresIn } = safeStreakData;
  const { progress } = getMilestoneInfo(miningStreak);
  const badge = getBadgeForStreak(miningStreak);
  
  const statusConfig = {
    full: {
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      borderColor: 'border-primary/20',
      icon: <Flame className="w-5 h-5" />,
      message: 'Keep it going!',
    },
    at_risk: {
      color: 'text-orange-500',
      bgColor: 'bg-orange-500/10',
      borderColor: 'border-orange-500/30',
      icon: <AlertTriangle className="w-5 h-5" />,
      message: 'Check in today to keep your streak!',
    },
    broken: {
      color: 'text-muted-foreground',
      bgColor: 'bg-muted/50',
      borderColor: 'border-border',
      icon: <Flame className="w-5 h-5" />,
      message: canRecover ? 'Recover your streak!' : 'Start a new streak today',
    },
  };

  const config = statusConfig[streakStatus];

  const handleCardClick = () => {
    if (streakStatus === 'at_risk' && onCheckin) {
      // Direct check-in for at-risk status
      return;
    }
    setShowDetail(true);
  };

  return (
    <>
      <div
        onClick={handleCardClick}
        className={cn(
          'w-full text-left cursor-pointer',
          'bg-card rounded-xl p-4',
          'border',
          config.borderColor,
          'transition-all duration-200',
          'hover:shadow-card-hover active:scale-[0.99]',
          className
        )}
      >
        <div className="flex items-start gap-3">
          {/* Icon */}
          <div className={cn(
            'w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0',
            config.bgColor,
            config.color
          )}>
            {config.icon}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            {/* Header row */}
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">Streak</span>
                {badge && (
                  <span className={cn('text-xs px-2 py-0.5 rounded-full bg-primary/10', badge.color)}>
                    {badge.emoji} {badge.label}
                  </span>
                )}
                {freezesAvailable > 0 && (
                  <span className="text-xs text-cyan-500 flex items-center gap-0.5">
                    <Snowflake className="w-3 h-3" />
                    {freezesAvailable}
                  </span>
                )}
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </div>

            {/* Main value */}
            <div className="flex items-baseline gap-1 mb-2">
              <span className={cn('text-2xl font-bold', config.color)}>
                {miningStreak}
              </span>
              <span className="text-sm text-muted-foreground">days</span>
              {currentBoost > 0 && (
                <span className="text-xs text-primary ml-2">
                  +{(currentBoost * 100).toFixed(0)}% boost
                </span>
              )}
            </div>

            {/* Progress to next milestone */}
            <div className="space-y-1.5">
              <Progress value={progress} className="h-1.5" />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{config.message}</span>
                <span className="flex items-center gap-1">
                  <Award className="w-3 h-3" />
                  {daysToNextMilestone} days to {nextMilestone}
                </span>
              </div>
            </div>

            {/* Action buttons for at-risk or broken state */}
            {(streakStatus === 'at_risk' || (streakStatus === 'broken' && canRecover)) && (
              <div className="mt-3 flex gap-2">
                {streakStatus === 'at_risk' && onCheckin && (
                  <Button 
                    size="sm" 
                    className="flex-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCheckin();
                    }}
                    disabled={isLoading}
                  >
                    {isLoading ? 'Checking in...' : 'Check in now'}
                  </Button>
                )}
                {streakStatus === 'broken' && canRecover && onRecover && (
                  <Button 
                    size="sm" 
                    variant="outline"
                    className="flex-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRecover();
                    }}
                    disabled={isLoading}
                  >
                    <RefreshCw className="w-3 h-3 mr-1" />
                    {isLoading ? 'Recovering...' : `Recover (${Math.ceil(recoveryExpiresIn || 0)}h left)`}
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Detail Sheet */}
      <StreakDetailSheet
        open={showDetail}
        onOpenChange={setShowDetail}
        streakData={safeStreakData}
        onCheckin={onCheckin}
        onRecover={onRecover}
        isLoading={isLoading}
      />
    </>
  );
});

StreakAchievementCard.displayName = 'StreakAchievementCard';