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
      icon: <Zap className="w-5 h-5" />,
      label: 'Boost Rate',
      onClick: onBoost,
      variant: 'primary',
    },
    {
      icon: <Globe className="w-5 h-5" />,
      label: 'Projects',
      onClick: onTakeAction,
      variant: 'default',
    },
    {
      icon: <Users className="w-5 h-5" />,
      label: 'Invite Team',
      onClick: onInvite,
      variant: 'info',
    },
  ];

  const variantStyles = {
    default: 'text-foreground bg-card hover:bg-muted',
    primary: 'text-primary bg-primary/10 hover:bg-primary/15',
    info: 'text-info bg-info/10 hover:bg-info/15',
  };

  return (
    <div className={cn('grid grid-cols-3 gap-2', className)}>
      {actions.map((action) => (
        <button
          key={action.label}
          onClick={action.onClick}
          className={cn(
            'flex flex-col items-center gap-1.5 py-3 px-2 rounded-lg',
            'border border-border/40',
            'transition-all duration-200',
            'active:scale-[0.97]',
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
