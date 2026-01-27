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
        'rounded-[20px] border border-border bg-card p-4',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <p className="text-[13px] text-muted-foreground uppercase tracking-wide">
            ECOIN Balance
          </p>
          {isLoading ? (
            <Skeleton className="h-8 w-28" />
          ) : (
            <div className="font-mono text-[28px] font-bold text-foreground tracking-tight">
              {balance.toFixed(6)}
            </div>
          )}
        </div>

        {/* Wallet quick action */}
        <button
          onClick={onWalletClick}
          className={cn(
            'w-10 h-10 rounded-xl',
            'bg-primary/10 text-primary',
            'flex items-center justify-center',
            'transition-all duration-150',
            'hover:bg-primary/20 active:scale-95',
            'touch-manipulation'
          )}
        >
          <Wallet className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
});

BalanceCard.displayName = 'BalanceCard';
