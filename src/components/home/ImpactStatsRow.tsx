import { memo } from 'react';
import { Leaf, Users, TreePine, LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ImpactStatsRowProps {
  className?: string;
}

interface StatItem {
  icon: LucideIcon;
  value: string;
  label: string;
  color: string;
}

/**
 * Compact row showing global environmental impact stats
 * Static data for now - can be connected to real-time stats later
 */
export const ImpactStatsRow = memo(({ className }: ImpactStatsRowProps) => {
  const stats: StatItem[] = [
    { icon: Users, value: '125K+', label: 'Users', color: 'text-foreground' },
    { icon: Leaf, value: '2.3M', label: 'CO₂ kg', color: 'text-primary' },
    { icon: TreePine, value: '450+', label: 'Projects', color: 'text-foreground' },
  ];

  return (
    <div className={cn(
      'flex items-center justify-between py-3 px-4 rounded-[14px] bg-card border border-border shadow-card',
      className
    )}>
      {stats.map((stat, index) => {
        const IconComponent = stat.icon;
        return (
          <div key={stat.label} className="flex items-center gap-2">
            {/* Rounded outline icon - 24px, 2px stroke */}
            <IconComponent className="w-5 h-5 text-muted-foreground" strokeWidth={2} />
            <span className={cn('text-sm font-semibold tabular-nums', stat.color)}>{stat.value}</span>
            <span className="text-xs text-muted-foreground">{stat.label}</span>
            {index < stats.length - 1 && (
              <span className="ml-3 w-px h-4 bg-border" />
            )}
          </div>
        );
      })}
    </div>
  );
});

ImpactStatsRow.displayName = 'ImpactStatsRow';
