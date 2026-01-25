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
    default: 'text-foreground bg-card hover:bg-muted border-border/50',
    primary: 'text-primary bg-primary/5 hover:bg-primary/10 border-primary/20',
    info: 'text-info bg-info/5 hover:bg-info/10 border-info/20',
  };

  return (
    <div className={cn('grid grid-cols-3 gap-1.5', className)}>
      {actions.map((action) => (
        <button
          key={action.label}
          onClick={action.onClick}
          className={cn(
            'flex flex-col items-center gap-1 py-2 px-1.5 rounded-md',
            'border',
            'transition-all duration-150',
            'active:scale-[0.97] touch-manipulation',
            variantStyles[action.variant || 'default']
          )}
        >
          {action.icon}
          <span className="text-[10px] font-medium">{action.label}</span>
        </button>
      ))}
    </div>
  );
});

QuickActionsRow.displayName = 'QuickActionsRow';
