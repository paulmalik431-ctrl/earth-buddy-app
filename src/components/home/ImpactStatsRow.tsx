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
      'flex items-center justify-between py-3 px-4 rounded-xl bg-card border border-border',
      className
    )}>
      {stats.map((stat, index) => (
        <div key={stat.label} className="flex items-center gap-2">
          <stat.icon className="w-4 h-4 text-muted-foreground" />
          <span className={cn('text-sm font-semibold', stat.color)}>{stat.value}</span>
          <span className="text-xs text-muted-foreground">{stat.label}</span>
          {index < stats.length - 1 && (
            <span className="ml-3 w-px h-4 bg-border" />
          )}
        </div>
      ))}
    </div>
  );
});

ImpactStatsRow.displayName = 'ImpactStatsRow';
