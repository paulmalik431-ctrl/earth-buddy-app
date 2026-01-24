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
    { icon: Users, value: '125K+', label: 'Active Users', color: 'text-primary' },
    { icon: Leaf, value: '2.3M', label: 'CO₂ Offset', color: 'text-emerald-500' },
    { icon: TreePine, value: '450+', label: 'Projects', color: 'text-green-600' },
  ];

  return (
    <div className={cn(
      'grid grid-cols-3 gap-2 p-3 rounded-lg bg-muted/30 border border-border/30',
      className
    )}>
      {stats.map((stat) => (
        <div key={stat.label} className="text-center">
          <stat.icon className={cn('w-4 h-4 mx-auto mb-1', stat.color)} />
          <div className="text-sm font-bold text-foreground">{stat.value}</div>
          <div className="text-[10px] text-muted-foreground">{stat.label}</div>
        </div>
      ))}
    </div>
  );
});

ImpactStatsRow.displayName = 'ImpactStatsRow';
