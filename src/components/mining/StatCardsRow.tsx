import { memo } from 'react';
import { Zap, Coins, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardsRowProps {
  /** Mining rate per hour */
  rate: number;
  /** Amount earned this session */
  earned: number;
  /** Next check-in time (Date or string) */
  nextCheckIn?: Date | string | null;
  className?: string;
}

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  className?: string;
}

const StatCard = memo(({ icon, label, value, className }: StatCardProps) => (
  <div 
    className={cn(
      'flex-1 bg-card/50 backdrop-blur-sm rounded-xl p-3',
      'border border-border/50',
      'text-center',
      className
    )}
  >
    <div className="flex items-center justify-center gap-1.5 text-muted-foreground mb-1">
      {icon}
      <span className="text-2xs uppercase tracking-wider">{label}</span>
    </div>
    <div className="font-mono text-sm font-semibold text-foreground truncate">
      {value}
    </div>
  </div>
));

StatCard.displayName = 'StatCard';

export const StatCardsRow = memo(({ 
  rate, 
  earned, 
  nextCheckIn,
  className 
}: StatCardsRowProps) => {
  const formatRate = (r: number) => {
    if (r >= 1) return r.toFixed(2);
    if (r >= 0.01) return r.toFixed(4);
    return r.toFixed(6);
  };

  const formatEarned = (e: number) => {
    if (e >= 1) return e.toFixed(2);
    if (e >= 0.01) return e.toFixed(4);
    return e.toFixed(6);
  };

  const formatNextCheckIn = () => {
    if (!nextCheckIn) return '—';
    const date = typeof nextCheckIn === 'string' ? new Date(nextCheckIn) : nextCheckIn;
    const now = new Date();
    const diff = date.getTime() - now.getTime();
    
    if (diff <= 0) return 'Now';
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  return (
    <div className={cn('flex gap-2', className)}>
      <StatCard
        icon={<Zap className="w-3 h-3" />}
        label="Rate"
        value={`${formatRate(rate)}/hr`}
      />
      <StatCard
        icon={<Coins className="w-3 h-3" />}
        label="Earned"
        value={formatEarned(earned)}
      />
      <StatCard
        icon={<Clock className="w-3 h-3" />}
        label="Check-in"
        value={formatNextCheckIn()}
      />
    </div>
  );
});

StatCardsRow.displayName = 'StatCardsRow';
