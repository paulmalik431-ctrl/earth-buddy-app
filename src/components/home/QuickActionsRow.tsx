import { memo } from 'react';
import { Zap, Globe, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

interface QuickAction {
  icon: React.ReactNode;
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
      icon: <Zap className="w-4 h-4" />,
      label: 'Boost',
      onClick: onBoost,
      variant: 'primary',
    },
    {
      icon: <Globe className="w-4 h-4" />,
      label: 'Projects',
      onClick: onTakeAction,
      variant: 'default',
    },
    {
      icon: <Users className="w-4 h-4" />,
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
      {actions.map((action) => (
        <button
          key={action.label}
          onClick={action.onClick}
          className={cn(
            'flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl',
            'border',
            'transition-all duration-150',
            'active:scale-[0.97] touch-manipulation',
            variantStyles[action.variant || 'default']
          )}
        >
          {action.icon}
          <span className="text-xs font-medium">{action.label}</span>
        </button>
      ))}
    </div>
  );
});

QuickActionsRow.displayName = 'QuickActionsRow';
