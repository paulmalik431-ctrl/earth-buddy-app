import { memo } from 'react';
import { CheckCircle2, Circle, Zap, Globe, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DailyProgressProps {
  hasMined: boolean;
  hasTakenAction: boolean;
  streakActive: boolean;
  className?: string;
}

export const DailyProgress = memo(({
  hasMined,
  hasTakenAction,
  streakActive,
  className,
}: DailyProgressProps) => {
  const tasks = [
    { label: 'Mine today', done: hasMined, icon: Zap },
    { label: 'Take Action', done: hasTakenAction, icon: Globe },
    { label: 'Keep streak', done: streakActive, icon: Flame },
  ];
  
  const completed = tasks.filter(t => t.done).length;

  return (
    <div className={cn('card-premium p-4', className)}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-foreground">Today's Progress</span>
        <span className="text-[11px] font-semibold text-primary">{completed}/{tasks.length}</span>
      </div>
      <div className="flex items-center gap-2">
        {tasks.map((task) => {
          const Icon = task.icon;
          return (
            <div
              key={task.label}
              className={cn(
                'flex-1 flex items-center gap-1.5 p-2 rounded-lg border transition-colors',
                task.done
                  ? 'bg-primary/8 border-primary/20'
                  : 'bg-muted/30 border-border/30'
              )}
            >
              {task.done ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-primary flex-shrink-0" />
              ) : (
                <Circle className="w-3.5 h-3.5 text-muted-foreground/40 flex-shrink-0" />
              )}
              <span className={cn(
                'text-[10px] font-medium',
                task.done ? 'text-primary' : 'text-muted-foreground'
              )}>
                {task.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
});

DailyProgress.displayName = 'DailyProgress';
