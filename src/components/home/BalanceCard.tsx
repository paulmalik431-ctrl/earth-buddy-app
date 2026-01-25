import { memo } from 'react';
import { Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

interface BalanceCardProps {
  balance: number;
  isLoading?: boolean;
  onWalletClick?: () => void;
  className?: string;
}

export const BalanceCard = memo(({
  balance,
  isLoading = false,
  onWalletClick,
  className,
}: BalanceCardProps) => {
  return (
    <div
      className={cn(
        'rounded-lg border border-border/50 bg-card p-3',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wide">
            ECOIN Balance
          </p>
          {isLoading ? (
            <Skeleton className="h-7 w-24" />
          ) : (
            <div className="font-mono text-xl font-bold text-foreground tracking-tight">
              {balance.toFixed(6)}
            </div>
          )}
        </div>

        {/* Wallet quick action */}
        <button
          onClick={onWalletClick}
          className={cn(
            'w-9 h-9 rounded-md',
            'bg-primary/10 text-primary',
            'flex items-center justify-center',
            'transition-all duration-150',
            'hover:bg-primary/15 active:scale-95',
            'touch-manipulation'
          )}
        >
          <Wallet className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
});

BalanceCard.displayName = 'BalanceCard';
