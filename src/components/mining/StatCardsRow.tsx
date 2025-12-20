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
  // Format rate with appropriate decimals (ECOIN/hr)
  const formatRate = (r: number) => {
    // Always show 6 decimals for precision
    return r.toFixed(6);
  };

  // Format earned amount with 6 decimals, avoiding floating point noise
  const formatEarned = (e: number) => {
    // Round to 6 decimal places to avoid floating point artifacts
    const rounded = Math.round(e * 1000000) / 1000000;
    return rounded.toFixed(6);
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
        label="ECOIN/hr"
        value={formatRate(rate)}
      />
      <StatCard
        icon={<Coins className="w-3 h-3" />}
        label="ECOIN"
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
