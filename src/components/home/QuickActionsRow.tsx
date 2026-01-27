import { memo } from 'react';
import { Zap, Globe, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

interface QuickAction {
  icon: typeof Zap;
  label: string;
  onClick: () => void;
  variant?: 'default' | 'primary' | 'info';
}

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
  const actions: QuickAction[] = [
    {
      icon: Zap,
      label: 'Boost',
      onClick: onBoost,
      variant: 'primary',
    },
    {
      icon: Globe,
      label: 'Projects',
      onClick: onTakeAction,
      variant: 'default',
    },
    {
      icon: Users,
      label: 'Invite',
      onClick: onInvite,
      variant: 'info',
    },
  ];

  const variantStyles = {
    default: 'text-foreground bg-card hover:bg-muted border-border',
    primary: 'text-primary bg-primary/10 hover:bg-primary/15 border-primary/30',
    info: 'text-info bg-info/10 hover:bg-info/15 border-info/30',
  };

  return (
    <div className={cn('grid grid-cols-3 gap-3', className)}>
      {actions.map((action) => {
        const IconComponent = action.icon;
        const isActive = action.variant === 'primary';
        
        return (
          <button
            key={action.label}
            onClick={action.onClick}
            className={cn(
              'flex flex-col items-center gap-1.5 py-3 px-2 rounded-[14px]',
              'border shadow-card',
              'transition-all duration-150',
              'active:scale-[0.97] touch-manipulation',
              variantStyles[action.variant || 'default']
            )}
          >
            {/* Rounded outline icon - 24px, 2px stroke */}
            <IconComponent 
              className={cn(
                "w-6 h-6",
                isActive && "icon-glow"
              )} 
              strokeWidth={2}
            />
            <span className="text-xs font-medium">{action.label}</span>
          </button>
        );
      })}
    </div>
  );
});

QuickActionsRow.displayName = 'QuickActionsRow';
