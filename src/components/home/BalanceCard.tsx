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
        'card-premium p-4',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">
            ECOIN Balance
          </p>
          {isLoading ? (
            <Skeleton className="h-8 w-28" />
          ) : (
            <div className="font-mono text-2xl font-bold text-foreground tracking-tight">
              {balance.toFixed(6)}
            </div>
          )}
        </div>

        {/* Wallet quick action */}
        <button
          onClick={onWalletClick}
          className={cn(
            'w-10 h-10 rounded-lg',
            'bg-primary/10 text-primary',
            'flex items-center justify-center',
            'transition-all duration-200',
            'hover:bg-primary/15 active:scale-95'
          )}
        >
          <Wallet className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
});

BalanceCard.displayName = 'BalanceCard';
