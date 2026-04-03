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
  const size = 200;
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
          {/* Earth globe */}
          <div
            className="absolute inset-0 rounded-full overflow-hidden"
            style={{
              background: isActive && !showPaused
                ? 'radial-gradient(ellipse at 30% 25%, hsl(151 70% 40%) 0%, hsl(200 60% 28%) 45%, hsl(220 50% 18%) 100%)'
                : showPaused
                ? 'radial-gradient(ellipse at 30% 25%, hsl(0 0% 22%) 0%, hsl(0 0% 14%) 100%)'
                : 'radial-gradient(ellipse at 30% 25%, hsl(151 50% 32%) 0%, hsl(200 40% 22%) 45%, hsl(220 30% 14%) 100%)',
              boxShadow: isActive && !showPaused
                ? 'inset 0 -6px 16px hsl(0 0% 0% / 0.4), inset 0 6px 12px hsl(0 0% 100% / 0.06)'
                : 'inset 0 -6px 16px hsl(0 0% 0% / 0.5), inset 0 4px 8px hsl(0 0% 100% / 0.04)',
            }}
          >
            {/* Land masses */}
            <div className="absolute opacity-25" style={{ width: '48%', height: '38%', top: '18%', left: '12%', background: 'hsl(151 50% 42%)', borderRadius: '60% 40% 50% 30% / 50% 60% 40% 50%' }} />
            <div className="absolute opacity-20" style={{ width: '32%', height: '28%', top: '52%', left: '42%', background: 'hsl(151 40% 38%)', borderRadius: '40% 60% 30% 50% / 60% 40% 50% 40%' }} />
            <div className="absolute opacity-15" style={{ width: '22%', height: '22%', top: '12%', left: '58%', background: 'hsl(151 35% 34%)', borderRadius: '50% 40% 60% 30%' }} />

            {/* Wave fill */}
            {isActive && !showPaused && (
              <div
                className="absolute inset-x-0 bottom-0 overflow-hidden"
                style={{ height: `${Math.min(progress, 100)}%`, transition: 'height 1s linear' }}
              >
                <div className="absolute inset-0" style={{
                  background: 'linear-gradient(to top, hsl(151 80% 45% / 0.3), hsl(151 80% 45% / 0.05))',
                }} />
                <svg className="absolute -top-2 left-0 w-full" viewBox="0 0 200 12" preserveAspectRatio="none" style={{ height: 10 }}>
                  <path d="M0,6 C30,1 70,11 100,6 C130,1 170,11 200,6 L200,12 L0,12 Z" fill="hsl(151 80% 50% / 0.2)">
                    <animateTransform attributeName="transform" type="translate" values="-200,0;0,0" dur="3s" repeatCount="indefinite" />
                  </path>
                  <path d="M0,6 C40,11 60,1 100,6 C140,11 160,1 200,6 L200,12 L0,12 Z" fill="hsl(151 80% 50% / 0.12)">
                    <animateTransform attributeName="transform" type="translate" values="0,0;-200,0" dur="4s" repeatCount="indefinite" />
                  </path>
                </svg>
              </div>
            )}

            {/* Atmosphere highlight */}
            <div className="absolute inset-0 rounded-full" style={{
              background: 'radial-gradient(ellipse at 25% 20%, hsl(0 0% 100% / 0.08) 0%, transparent 60%)',
            }} />
          </div>

          {/* Border ring */}
          <div className="absolute inset-0 rounded-full" style={{
            border: isActive && !showPaused
              ? '2px solid hsl(151 80% 45% / 0.4)'
              : showPaused
              ? '2px solid hsl(0 0% 25%)'
              : '2px solid hsl(151 60% 35% / 0.25)',
          }} />

          {/* Center content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center z-10">
            {isLoading ? (
              <div className="animate-pulse space-y-2">
                <div className="w-6 h-6 rounded-full bg-white/15 mx-auto" />
                <div className="w-14 h-2.5 bg-white/15 rounded mx-auto" />
              </div>
            ) : isActive && !showPaused ? (
              <>
                <span className="font-mono text-2xl font-bold text-white drop-shadow-lg animate-count-up">
                  {earned.toFixed(6)}
                </span>
                <span className="text-[10px] text-white/60 uppercase tracking-[0.2em] mt-1 font-medium">
                  ECOIN
                </span>
              </>
            ) : (
              <>
                <span className="text-lg font-bold text-white drop-shadow-lg">
                  {showPaused ? 'Continue' : 'Start Mining'}
                </span>
                <span className="text-[11px] text-white/50 mt-1 font-medium">
                  {showPaused ? 'Tap to resume' : 'Tap to begin'}
                </span>
              </>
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
