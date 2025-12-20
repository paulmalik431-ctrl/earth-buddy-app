import { memo, useState } from 'react';
import { Award, ChevronRight, Snowflake, AlertTriangle, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { StreakDetailSheet } from './StreakDetailSheet';

// TikTok-style animated fire icon
const TikTokFire = ({ active, className }: { active: boolean; className?: string }) => (
  <div className={cn("relative", className)}>
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn(
        "w-full h-full transition-all duration-300",
        active ? "drop-shadow-[0_0_8px_rgba(251,146,60,0.8)]" : ""
      )}
    >
      {/* Main flame */}
      <path
        d="M12 2C12 2 9.5 6 9.5 9.5C9.5 11.5 10.5 13 12 13.5C13.5 13 14.5 11.5 14.5 9.5C14.5 6 12 2 12 2Z"
        className={cn(
          "transition-all duration-300",
          active 
            ? "fill-orange-400 animate-pulse" 
            : "fill-muted-foreground/30"
        )}
      />
      {/* Outer flame */}
      <path
        d="M12 23C16.4183 23 20 19.4183 20 15C20 10.5 16 6 12 2C8 6 4 10.5 4 15C4 19.4183 7.58172 23 12 23Z"
        className={cn(
          "transition-all duration-300",
          active 
            ? "fill-orange-500" 
            : "fill-muted-foreground/20"
        )}
      />
      {/* Inner glow */}
      <path
        d="M12 20C14.7614 20 17 17.7614 17 15C17 12.5 14.5 9.5 12 6C9.5 9.5 7 12.5 7 15C7 17.7614 9.23858 20 12 20Z"
        className={cn(
          "transition-all duration-300",
          active 
            ? "fill-yellow-400" 
            : "fill-muted-foreground/10"
        )}
      />
      {/* Core */}
      <ellipse
        cx="12"
        cy="16"
        rx="2.5"
        ry="3"
        className={cn(
          "transition-all duration-300",
          active 
            ? "fill-yellow-200" 
            : "fill-muted-foreground/5"
        )}
      />
    </svg>
    {/* Glow effect when active */}
    {active && (
      <div className="absolute inset-0 animate-ping opacity-30">
        <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
          <path
            d="M12 23C16.4183 23 20 19.4183 20 15C20 10.5 16 6 12 2C8 6 4 10.5 4 15C4 19.4183 7.58172 23 12 23Z"
            className="fill-orange-500/50"
          />
        </svg>
      </div>
    )}
  </div>
);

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
  onEarnFreeze?: () => Promise<boolean>;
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
  onEarnFreeze,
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
      color: 'text-orange-500',
      bgColor: 'bg-orange-500/10',
      borderColor: 'border-orange-500/20',
      icon: <TikTokFire active={true} className="w-5 h-5" />,
      message: 'Keep it going!',
      fireActive: true,
    },
    at_risk: {
      color: 'text-orange-500',
      bgColor: 'bg-orange-500/10',
      borderColor: 'border-orange-500/30',
      icon: <AlertTriangle className="w-5 h-5" />,
      message: 'Check in today to keep your streak!',
      fireActive: true,
    },
    broken: {
      color: 'text-muted-foreground',
      bgColor: 'bg-muted/50',
      borderColor: 'border-border',
      icon: <TikTokFire active={false} className="w-5 h-5" />,
      message: 'Streak broken',
      fireActive: false,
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
          'card-premium p-4',
          'transition-all duration-200',
          'hover:shadow-lg active:scale-[0.99]',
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
            {streakStatus === 'at_risk' && onCheckin && (
              <div className="mt-3">
                <Button 
                  size="sm" 
                  className="w-full"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCheckin();
                  }}
                  disabled={isLoading}
                >
                  {isLoading ? 'Checking in...' : 'Check in now'}
                </Button>
              </div>
            )}
            
            {/* Recover button when streak is broken AND there is something to recover */}
            {streakStatus === 'broken' && miningStreak > 0 && onRecover && (
              <div className="mt-3">
                <Button 
                  size="sm" 
                  variant="outline"
                  className="w-full border-orange-500/30 text-orange-500 hover:bg-orange-500/10"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRecover();
                  }}
                  disabled={isLoading || !canRecover}
                >
                  <RefreshCw className="w-3 h-3 mr-1" />
                  {isLoading ? 'Recovering...' : 'Recover Streak'}
                </Button>
                {!canRecover && (
                  <p className="text-xs text-muted-foreground text-center mt-1">
                    Recovery not available yet (once every 7 days)
                  </p>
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
        onEarnFreeze={onEarnFreeze}
        isLoading={isLoading}
      />
    </>
  );
});

StreakAchievementCard.displayName = 'StreakAchievementCard';