import { memo, useState } from 'react';
import { Flame, Award, Trophy, Target, TrendingUp, RefreshCw, Leaf, Calendar } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { StreakFreezeCard } from './StreakFreezeCard';
import { StreakCalendar } from './StreakCalendar';
import type { StreakData } from './StreakAchievementCard';

interface StreakDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  streakData: StreakData;
  onCheckin?: () => Promise<boolean | void>;
  onRecover?: () => Promise<boolean | void>;
  onEarnFreeze?: () => Promise<boolean>;
  isLoading?: boolean;
}

const MILESTONES = [3, 7, 14, 30, 60, 100, 200, 365, 400, 500, 730];
const MILESTONE_LABELS: Record<number, string> = {
  3: 'Beginner',
  7: 'Starter',
  14: 'Rising Star',
  30: 'Bronze',
  60: 'Silver',
  100: 'Gold',
  200: 'Diamond',
  365: 'Legend',
  400: 'Master',
  500: 'Superstar',
  730: 'Champion'
};

const STREAK_BOOSTS: Record<number, number> = {
  3: 2, 7: 4, 14: 6, 30: 8, 60: 10, 100: 12, 200: 13, 365: 15, 400: 15, 500: 15, 730: 15
};

const MilestoneProgress = memo(({ currentStreak }: { currentStreak: number }) => {
  return (
    <div className="space-y-3">
      <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
        <Target className="w-4 h-4 text-primary" />
        Milestone Progress
      </h4>
      <div className="space-y-2">
        {MILESTONES.map((milestone, index) => {
          const isCompleted = currentStreak >= milestone;
          const isNext = !isCompleted && (index === 0 || currentStreak >= MILESTONES[index - 1]);
          const progress = isCompleted ? 100 : isNext ? (currentStreak / milestone) * 100 : 0;
          const boost = STREAK_BOOSTS[milestone];
          
          return (
            <div 
              key={milestone}
              className={cn(
                'flex items-center gap-3 p-2 rounded-lg',
                isCompleted && 'bg-primary/5',
                isNext && 'bg-card border border-primary/30',
                !isCompleted && !isNext && 'opacity-50'
              )}
            >
              <div className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold',
                isCompleted ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
              )}>
                {milestone}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className={cn(
                    'text-sm font-medium',
                    isCompleted ? 'text-primary' : 'text-foreground'
                  )}>
                    {MILESTONE_LABELS[milestone]}
                  </span>
                  <span className="text-xs text-muted-foreground">+{boost}%</span>
                </div>
                {isNext && (
                  <Progress value={progress} className="h-1 mt-1" />
                )}
              </div>
              {isCompleted && (
                <Award className="w-4 h-4 text-primary" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
});

MilestoneProgress.displayName = 'MilestoneProgress';

const StreakStats = memo(({ streakData, type }: { streakData: StreakData; type: 'mining' | 'impact' }) => {
  const current = type === 'mining' ? streakData.miningStreak : streakData.impactStreak;
  const best = type === 'mining' ? streakData.miningStreakBest : streakData.impactStreakBest;
  
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="bg-card rounded-lg p-3 border border-border/50">
        <div className="flex items-center gap-2 mb-1">
          <Flame className="w-4 h-4 text-primary" />
          <span className="text-xs text-muted-foreground">Current</span>
        </div>
        <div className="text-2xl font-bold text-foreground">{current}</div>
        <div className="text-xs text-muted-foreground">days</div>
      </div>
      <div className="bg-card rounded-lg p-3 border border-border/50">
        <div className="flex items-center gap-2 mb-1">
          <Trophy className="w-4 h-4 text-yellow-500" />
          <span className="text-xs text-muted-foreground">Personal Best</span>
        </div>
        <div className="text-2xl font-bold text-foreground">{best}</div>
        <div className="text-xs text-muted-foreground">days</div>
      </div>
    </div>
  );
});

StreakStats.displayName = 'StreakStats';

export const StreakDetailSheet = memo(({
  open,
  onOpenChange,
  streakData,
  onCheckin,
  onRecover,
  onEarnFreeze,
  isLoading = false,
}: StreakDetailSheetProps) => {
  const [activeTab, setActiveTab] = useState<'mining' | 'impact' | 'calendar'>('mining');
  
  const { streakStatus, freezesAvailable, currentBoost, canRecover, nextMilestone, daysToNextMilestone } = streakData;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl max-h-[90vh] overflow-y-auto">
        <SheetHeader className="text-left pb-4">
          <SheetTitle className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-primary" />
            Your Streak
          </SheetTitle>
          <SheetDescription>
            Check in daily to build your streak and earn bonus rewards.
          </SheetDescription>
        </SheetHeader>

        {/* Tabs for Mining vs Impact vs Calendar */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'mining' | 'impact' | 'calendar')} className="mb-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="mining" className="flex items-center gap-1.5 text-xs">
              <Flame className="w-3.5 h-3.5" />
              Mining
            </TabsTrigger>
            <TabsTrigger value="impact" className="flex items-center gap-1.5 text-xs">
              <Leaf className="w-3.5 h-3.5" />
              Impact
            </TabsTrigger>
            <TabsTrigger value="calendar" className="flex items-center gap-1.5 text-xs">
              <Calendar className="w-3.5 h-3.5" />
              History
            </TabsTrigger>
          </TabsList>

          <TabsContent value="mining" className="space-y-4 mt-4">
            <StreakStats streakData={streakData} type="mining" />
            
            {/* Current boost */}
            {currentBoost > 0 && (
              <div className="bg-primary/5 rounded-lg p-3 border border-primary/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium">Streak Boost Active</span>
                  </div>
                  <span className="text-lg font-bold text-primary">+{(currentBoost * 100).toFixed(0)}%</span>
                </div>
              </div>
            )}

            {/* Next milestone */}
            <div className="bg-card rounded-lg p-3 border border-border/50">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">Next milestone</span>
                <span className="text-sm font-medium">{nextMilestone} days</span>
              </div>
              <Progress value={((nextMilestone - daysToNextMilestone) / nextMilestone) * 100} className="h-2" />
              <p className="text-xs text-muted-foreground mt-2">
                {daysToNextMilestone} more days to unlock +{STREAK_BOOSTS[nextMilestone] || 15}% boost
              </p>
            </div>

            {/* Streak protection */}
            {onEarnFreeze && (
              <StreakFreezeCard
                freezesAvailable={freezesAvailable}
                maxFreezes={2}
                onEarnFreeze={onEarnFreeze}
                isLoading={isLoading}
              />
            )}

            <MilestoneProgress currentStreak={streakData.miningStreak} />
          </TabsContent>

          <TabsContent value="impact" className="space-y-4 mt-4">
            <StreakStats streakData={streakData} type="impact" />
            
            <div className="bg-muted/50 rounded-lg p-4 text-center">
              <Leaf className="w-8 h-8 text-primary mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                Complete climate action gigs daily to build your Impact Streak!
              </p>
            </div>

            <MilestoneProgress currentStreak={streakData.impactStreak} />
          </TabsContent>

          <TabsContent value="calendar" className="mt-4">
            <StreakCalendar />
          </TabsContent>
        </Tabs>

        {/* Action buttons */}
        <div className="space-y-2 pt-4 border-t border-border">
          {streakStatus === 'at_risk' && onCheckin && (
            <Button 
              className="w-full" 
              onClick={onCheckin}
              disabled={isLoading}
            >
              <Flame className="w-4 h-4 mr-2" />
              {isLoading ? 'Checking in...' : 'Check in now'}
            </Button>
          )}
          
          {streakStatus === 'broken' && streakData.miningStreak > 0 && onRecover && (
            <div className="space-y-2">
              <Button 
                variant="outline" 
                className="w-full border-orange-500/30 text-orange-500 hover:bg-orange-500/10"
                onClick={onRecover}
                disabled={isLoading || !canRecover}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                {isLoading ? 'Recovering...' : 'Recover Streak'}
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                {canRecover
                  ? 'Watch a short video to recover your streak. Available once every 7 days.'
                  : 'Recovery not available yet (once every 7 days).'}
              </p>
            </div>
          )}

          {streakStatus === 'full' && (
            <div className="text-center text-sm text-muted-foreground py-2">
              ✓ You've checked in today! Come back tomorrow.
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
});

StreakDetailSheet.displayName = 'StreakDetailSheet';