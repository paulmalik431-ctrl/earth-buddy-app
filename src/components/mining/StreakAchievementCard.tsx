import { memo } from 'react';
import { Flame, Award, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';

interface StreakAchievementCardProps {
  /** Current streak in days */
  currentStreak: number;
  /** Status of the streak */
  status: 'full' | 'half_dead' | 'dead';
  /** Next milestone to reach */
  nextMilestone?: number;
  /** Callback when card is tapped */
  onTap?: () => void;
  className?: string;
}

// Milestone badges
const MILESTONES = [7, 30, 60, 100, 200, 365, 500, 1000];

const getMilestoneInfo = (currentStreak: number) => {
  const next = MILESTONES.find(m => m > currentStreak) || currentStreak + 100;
  const prev = [...MILESTONES].reverse().find(m => m <= currentStreak) || 0;
  const progress = prev === 0 
    ? (currentStreak / next) * 100 
    : ((currentStreak - prev) / (next - prev)) * 100;
  const daysToNext = next - currentStreak;
  
  return { next, prev, progress, daysToNext };
};

const getBadgeForStreak = (streak: number) => {
  if (streak >= 365) return { emoji: '🏆', label: 'Legend' };
  if (streak >= 100) return { emoji: '💎', label: 'Diamond' };
  if (streak >= 60) return { emoji: '🥇', label: 'Gold' };
  if (streak >= 30) return { emoji: '🥈', label: 'Silver' };
  if (streak >= 7) return { emoji: '🥉', label: 'Bronze' };
  return null;
};

export const StreakAchievementCard = memo(({
  currentStreak,
  status,
  onTap,
  className,
}: StreakAchievementCardProps) => {
  const { next, progress, daysToNext } = getMilestoneInfo(currentStreak);
  const badge = getBadgeForStreak(currentStreak);
  
  const statusConfig = {
    full: {
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      borderColor: 'border-primary/20',
      icon: <Flame className="w-5 h-5" />,
      message: 'Keep it going!',
    },
    half_dead: {
      color: 'text-orange-500',
      bgColor: 'bg-orange-500/10',
      borderColor: 'border-orange-500/20',
      icon: <Flame className="w-5 h-5" />,
      message: 'Check in to save your streak!',
    },
    dead: {
      color: 'text-muted-foreground',
      bgColor: 'bg-muted/50',
      borderColor: 'border-border',
      icon: <Flame className="w-5 h-5" />,
      message: 'Start a new streak today',
    },
  };

  const config = statusConfig[status];

  return (
    <button
      onClick={onTap}
      className={cn(
        'w-full text-left',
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
                <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                  {badge.emoji} {badge.label}
                </span>
              )}
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </div>

          {/* Main value */}
          <div className="flex items-baseline gap-1 mb-2">
            <span className={cn('text-2xl font-bold', config.color)}>
              {currentStreak}
            </span>
            <span className="text-sm text-muted-foreground">days</span>
          </div>

          {/* Progress to next milestone */}
          <div className="space-y-1.5">
            <Progress value={progress} className="h-1.5" />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{config.message}</span>
              <span className="flex items-center gap-1">
                <Award className="w-3 h-3" />
                {daysToNext} days to {next}
              </span>
            </div>
          </div>
        </div>
      </div>
    </button>
  );
});

StreakAchievementCard.displayName = 'StreakAchievementCard';
