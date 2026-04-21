import { memo } from 'react';
import { cn } from '@/lib/utils';

interface EarthMiningButtonProps {
  isActive: boolean;
  isPaused?: boolean;
  isLoading?: boolean;
  progress: number;
  earned: number;
  sessionNumber?: 1 | 2;
  onTap: () => void;
  className?: string;
}

export const EarthMiningButton = memo(({
  isActive,
  isPaused = false,
  isLoading = false,
  progress,
  earned,
  sessionNumber = 1,
  onTap,
  className,
}: EarthMiningButtonProps) => {
  const size = typeof window !== 'undefined'
    ? Math.min(200, Math.max(160, window.innerHeight * 0.28))
    : 200;
  const showPaused = isPaused;

  return (
    <div className={cn('flex flex-col items-center py-2', className)}>
      {/* Session dots */}
      <div className="flex items-center gap-3 mb-4">
        <div className={cn(
          'w-2 h-2 rounded-full transition-colors',
          sessionNumber === 1 && isActive && !showPaused ? 'bg-primary eco-glow-sm' : 'bg-muted-foreground/30'
        )} />
        <span className="text-[11px] text-muted-foreground font-medium tracking-wide uppercase">
          Session {sessionNumber} of 2
        </span>
        <div className={cn(
          'w-2 h-2 rounded-full transition-colors',
          sessionNumber === 2 && isActive && !showPaused ? 'bg-primary eco-glow-sm' : 'bg-muted-foreground/20'
        )} />
      </div>

      {/* Outer glow ring */}
      <div className="relative" style={{ width: size + 24, height: size + 24 }}>
        {/* Pulsing ring when active */}
        {isActive && !showPaused && (
          <>
            <div className="absolute inset-0 rounded-full border border-primary/20 animate-pulse-ring" />
            <div className="absolute inset-2 rounded-full border border-primary/10 animate-pulse-ring" style={{ animationDelay: '1s' }} />
          </>
        )}

        {/* Main button */}
        <button
          onClick={onTap}
          disabled={isLoading}
          className={cn(
            'absolute inset-3 rounded-full focus:outline-none touch-manipulation',
            'transition-transform duration-200',
            !isLoading && 'active:scale-[0.95]',
            isLoading && 'cursor-wait',
            isActive && !showPaused && 'mining-active',
          )}
          style={{ width: size, height: size }}
        >
          <div className="relative w-full h-full rounded-full flex items-center justify-center">
            {/* Outer progress ring */}
            <svg
              className="absolute inset-0 w-full h-full -rotate-90"
              viewBox="0 0 200 200"
            >
              {/* Track */}
              <circle
                cx="100" cy="100" r="88"
                fill="none"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="4"
              />
              {/* Progress */}
              {isActive && !isPaused && (
                <circle
                  cx="100" cy="100" r="88"
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 88}`}
                  strokeDashoffset={`${2 * Math.PI * 88 * (1 - (progress / 100))}`}
                  className="transition-all duration-1000"
                />
              )}
            </svg>

            {/* Earth circle */}
            <div className={cn(
              "relative w-[72%] h-[72%] rounded-full flex items-center justify-center",
              "transition-all duration-300",
              isActive && !isPaused
                ? "bg-gradient-to-br from-emerald-600 via-green-500 to-teal-600 shadow-lg"
                : isPaused
                ? "bg-gradient-to-br from-amber-600 via-orange-500 to-amber-600"
                : "bg-gradient-to-br from-slate-700 via-slate-600 to-slate-800",
            )}>
              {/* Continent shapes using CSS */}
              <div className="absolute inset-0 rounded-full overflow-hidden opacity-30">
                <div className="absolute top-[20%] left-[15%] w-[35%] h-[25%]
                                bg-white/40 rounded-full rotate-12" />
                <div className="absolute top-[45%] left-[30%] w-[20%] h-[30%]
                                bg-white/40 rounded-full -rotate-6" />
                <div className="absolute top-[30%] right-[15%] w-[25%] h-[35%]
                                bg-white/40 rounded-full rotate-6" />
              </div>

              {/* Center icon */}
              {isLoading ? (
                <div className="w-8 h-8 border-2 border-white/60 border-t-transparent
                                rounded-full animate-spin" />
              ) : isPaused ? (
                <div className="flex flex-col items-center gap-1">
                  <span className="text-2xl">⏸️</span>
                  <span className="text-white/80 text-[10px] font-bold uppercase tracking-wider">
                    Paused
                  </span>
                </div>
              ) : isActive ? (
                <div className="flex flex-col items-center gap-1">
                  <div className="relative">
                    <div className="w-3 h-3 rounded-full bg-white animate-ping
                                    absolute inset-0 opacity-75" />
                    <div className="w-3 h-3 rounded-full bg-white relative" />
                  </div>
                  <span className="text-white/80 text-[10px] font-bold uppercase tracking-wider mt-1">
                    Mining
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1">
                  <span className="text-3xl">🌍</span>
                  <span className="text-white/70 text-[10px] font-bold uppercase tracking-wider">
                    Tap to Mine
                  </span>
                </div>
              )}

              {/* Pulse rings when active */}
              {isActive && !isPaused && (
                <>
                  <div className="absolute inset-0 rounded-full border border-primary/30
                                  animate-ping opacity-30" />
                </>
              )}
            </div>

            {/* Earned display */}
            {isActive && earned > 0 && (
              <div className="absolute -bottom-1 left-1/2 -translate-x-1/2
                              px-3 py-1 rounded-full bg-primary/20 border border-primary/30
                              backdrop-blur-sm">
                <span className="text-[11px] font-bold text-primary tabular-nums font-mono">
                  +{earned.toFixed(6)}
                </span>
              </div>
            )}
          </div>
        </button>
      </div>

      {/* Status chip */}
      <div className={cn(
        'mt-2 px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors',
        isActive && !showPaused
          ? 'bg-primary/10 text-primary border-primary/20'
          : showPaused
          ? 'bg-warning/10 text-warning border-warning/20'
          : 'bg-muted text-muted-foreground border-border'
      )}>
        {isActive && !showPaused ? '⚡ Mining Active' : showPaused ? '⏸ Session Paused' : '● Ready to Mine'}
      </div>
    </div>
  );
});

EarthMiningButton.displayName = 'EarthMiningButton';
