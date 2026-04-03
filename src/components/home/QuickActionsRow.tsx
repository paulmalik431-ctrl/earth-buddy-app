import { memo } from 'react';
import { Zap, Globe, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

interface QuickActionsRowProps {
  onBoost: () => void;
  onTakeAction: () => void;
  onInvite: () => void;
  className?: string;
}

export const QuickActionsRow = memo(({
  onBoost,
  onTakeAction,
  onInvite,
  className,
}: QuickActionsRowProps) => {
  const actions = [
    { icon: Zap, label: 'Boost', onClick: onBoost, accent: true },
    { icon: Globe, label: 'Take Action', onClick: onTakeAction },
    { icon: Users, label: 'Invite', onClick: onInvite },
  ];

  return (
    <div className={cn('grid grid-cols-3 gap-2.5', className)}>
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <button
            key={action.label}
            onClick={action.onClick}
            className={cn(
              'flex flex-col items-center gap-2 py-3.5 px-2 rounded-2xl',
              'border transition-all duration-150',
              'active:scale-[0.96] touch-manipulation',
              action.accent
                ? 'bg-primary/8 border-primary/20 text-primary hover:bg-primary/12'
                : 'bg-card border-border/50 text-foreground hover:bg-muted'
            )}
          >
            <div className={cn(
              'w-10 h-10 rounded-xl flex items-center justify-center',
              action.accent ? 'bg-primary/15' : 'bg-muted'
            )}>
              <Icon className={cn('w-5 h-5', action.accent && 'icon-glow')} strokeWidth={2} />
            </div>
            <span className="text-xs font-semibold">{action.label}</span>
          </button>
        );
      })}
    </div>
  );
});

QuickActionsRow.displayName = 'QuickActionsRow';
