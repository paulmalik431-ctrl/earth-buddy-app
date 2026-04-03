import { memo, useEffect, useRef, useState } from 'react';
import { Wallet, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

interface BalanceCardProps {
  balance: number;
  isLoading?: boolean;
  isMining?: boolean;
  miningRate?: number;
  streak?: number;
  onWalletClick?: () => void;
  className?: string;
}

/** Animated number display that smoothly counts to target */
const AnimatedBalance = ({ value }: { value: number }) => {
  const [display, setDisplay] = useState(value);
  const rafRef = useRef<number>(0);
  const prevRef = useRef(value);

  useEffect(() => {
    const from = prevRef.current;
    const to = value;
    if (Math.abs(to - from) < 0.0000001) { setDisplay(to); return; }
    const duration = 600;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3); // easeOutCubic
      setDisplay(from + (to - from) * ease);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    prevRef.current = to;
    return () => cancelAnimationFrame(rafRef.current);
  }, [value]);

  return (
    <span className="font-mono text-[32px] font-bold tracking-tight tabular-nums text-foreground">
      {display.toFixed(6)}
    </span>
  );
};

export const BalanceCard = memo(({
  balance,
  isLoading = false,
  isMining = false,
  miningRate = 0,
  streak = 0,
  onWalletClick,
  className,
}: BalanceCardProps) => {
  return (
    <div className={cn('card-premium p-5', className)}>
      {/* Top row: label + wallet button */}
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest">
          Ecoin Balance
        </p>
        <button
          onClick={onWalletClick}
          className={cn(
            'w-9 h-9 rounded-xl',
            'bg-primary/10 text-primary',
            'flex items-center justify-center',
            'transition-all duration-150',
            'hover:bg-primary/20 active:scale-95',
            'touch-manipulation'
          )}
        >
          <Wallet className="w-5 h-5" strokeWidth={2} />
        </button>
      </div>

      {/* Balance */}
      {isLoading ? (
        <Skeleton className="h-9 w-36 mb-3" />
      ) : (
        <div className="mb-3">
          <AnimatedBalance value={balance} />
          <span className="text-xs text-muted-foreground ml-1.5 font-medium">ECOIN</span>
        </div>
      )}

      {/* Status pills */}
      <div className="flex items-center gap-2">
        {isMining && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-[11px] font-medium text-primary">Mining</span>
          </div>
        )}
        {miningRate > 0 && (
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-muted">
            <TrendingUp className="w-3 h-3 text-muted-foreground" />
            <span className="text-[11px] font-medium text-muted-foreground">{miningRate.toFixed(4)}/hr</span>
          </div>
        )}
        {streak > 0 && (
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-warning/10 border border-warning/20">
            <span className="text-[11px]">🔥</span>
            <span className="text-[11px] font-semibold text-warning">{streak}</span>
          </div>
        )}
      </div>
    </div>
  );
});

BalanceCard.displayName = 'BalanceCard';
