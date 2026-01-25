import { memo } from 'react';
import { Leaf, Users, TreePine } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ImpactStatsRowProps {
  className?: string;
}

/**
 * Compact row showing global environmental impact stats
 * Static data for now - can be connected to real-time stats later
 */
export const ImpactStatsRow = memo(({ className }: ImpactStatsRowProps) => {
  const stats = [
    { icon: Users, value: '125K+', label: 'Users', color: 'text-foreground' },
    { icon: Leaf, value: '2.3M', label: 'CO₂ kg', color: 'text-primary' },
    { icon: TreePine, value: '450+', label: 'Projects', color: 'text-foreground' },
  ];

  return (
    <div className={cn(
      'flex items-center justify-between py-2 px-3 rounded-md bg-card border border-border/50',
      className
    )}>
      {stats.map((stat, index) => (
        <div key={stat.label} className="flex items-center gap-1.5">
          <stat.icon className="w-3.5 h-3.5 text-muted-foreground" />
          <span className={cn('text-xs font-semibold', stat.color)}>{stat.value}</span>
          <span className="text-[10px] text-muted-foreground">{stat.label}</span>
          {index < stats.length - 1 && (
            <span className="ml-2 w-px h-3 bg-border/50" />
          )}
        </div>
      ))}
    </div>
  );
});

ImpactStatsRow.displayName = 'ImpactStatsRow';
