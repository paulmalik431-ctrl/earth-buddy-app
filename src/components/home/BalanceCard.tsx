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
        'card-premium p-5',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">
            ECOIN Balance
          </p>
          {isLoading ? (
            <Skeleton className="h-9 w-32" />
          ) : (
            <div className="font-mono text-3xl font-bold text-foreground tracking-tight">
              {balance.toFixed(6)}
            </div>
          )}
        </div>

        {/* Wallet quick action */}
        <button
          onClick={onWalletClick}
          className={cn(
            'w-12 h-12 rounded-xl',
            'bg-primary/10 text-primary',
            'flex items-center justify-center',
            'transition-all duration-200',
            'hover:bg-primary/15 active:scale-95'
          )}
        >
          <Wallet className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
});

BalanceCard.displayName = 'BalanceCard';
