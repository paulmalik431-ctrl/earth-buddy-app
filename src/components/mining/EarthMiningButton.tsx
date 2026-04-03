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

/**
 * Earth-style circular mining button with wave fill animation.
 * - Looks like Earth with blue/green gradient
 * - Wave animation fills from bottom during mining
 * - Shows earned ECOIN in center when active
 * - Shows "Start Mining" / "Continue" when idle
 */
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
  const size = 180;
  const showPaused = isPaused;

  return (
    <div className={cn('flex flex-col items-center', className)}>
      {/* Session indicator */}
      <div className="flex items-center gap-2 mb-3">
        <div className={cn(
          'w-2 h-2 rounded-full',
          sessionNumber === 1
            ? (isActive && !showPaused ? 'bg-primary' : 'bg-muted-foreground/40')
            : 'bg-primary/40'
        )} />
        <span className="text-xs text-muted-foreground font-medium">
          Session {sessionNumber} of 2
        </span>
        <div className={cn(
          'w-2 h-2 rounded-full',
          sessionNumber === 2
            ? (isActive && !showPaused ? 'bg-primary' : 'bg-muted-foreground/40')
            : 'bg-muted-foreground/20'
        )} />
      </div>

      {/* Earth Button */}
      <button
        onClick={onTap}
        disabled={isLoading}
        className={cn(
          'relative rounded-full focus:outline-none touch-manipulation',
          'transition-transform duration-150',
          !isLoading && 'active:scale-[0.96]',
          isLoading && 'cursor-wait',
          isActive && !showPaused && 'mining-active',
        )}
        style={{ width: size, height: size }}
      >
        {/* Earth base - blue/green gradient globe */}
        <div
          className="absolute inset-0 rounded-full overflow-hidden"
          style={{
            background: isActive && !showPaused
              ? 'radial-gradient(ellipse at 35% 30%, hsl(151 80% 35%) 0%, hsl(200 70% 25%) 50%, hsl(220 60% 15%) 100%)'
              : showPaused
              ? 'radial-gradient(ellipse at 35% 30%, hsl(0 0% 25%) 0%, hsl(0 0% 15%) 100%)'
              : 'radial-gradient(ellipse at 35% 30%, hsl(151 60% 30%) 0%, hsl(200 50% 20%) 50%, hsl(220 40% 12%) 100%)',
            boxShadow: isActive && !showPaused
              ? 'inset 0 -4px 12px hsl(0 0% 0% / 0.4), inset 0 4px 8px hsl(0 0% 100% / 0.08)'
              : 'inset 0 -4px 12px hsl(0 0% 0% / 0.5), inset 0 4px 8px hsl(0 0% 100% / 0.05)',
          }}
        >
          {/* Land masses - subtle decorative shapes */}
          <div
            className="absolute opacity-30"
            style={{
              width: '45%', height: '35%', top: '20%', left: '15%',
              background: 'hsl(151 60% 40%)',
              borderRadius: '60% 40% 50% 30% / 50% 60% 40% 50%',
            }}
          />
          <div
            className="absolute opacity-20"
            style={{
              width: '30%', height: '25%', top: '55%', left: '45%',
              background: 'hsl(151 50% 35%)',
              borderRadius: '40% 60% 30% 50% / 60% 40% 50% 40%',
            }}
          />
          <div
            className="absolute opacity-15"
            style={{
              width: '20%', height: '20%', top: '15%', left: '60%',
              background: 'hsl(151 40% 30%)',
              borderRadius: '50% 40% 60% 30%',
            }}
          />

          {/* Wave fill effect when mining */}
          {isActive && !showPaused && (
            <div
              className="absolute inset-x-0 bottom-0 overflow-hidden"
              style={{ height: `${Math.min(progress, 100)}%`, transition: 'height 1s linear' }}
            >
              <div className="absolute inset-0" style={{
                background: 'linear-gradient(to top, hsl(151 100% 45% / 0.35), hsl(151 100% 45% / 0.1))',
              }} />
              {/* Wave SVG */}
              <svg
                className="absolute -top-2 left-0 w-full"
                viewBox="0 0 200 12"
                preserveAspectRatio="none"
                style={{ height: 12 }}
              >
                <path
                  d="M0,6 C30,0 70,12 100,6 C130,0 170,12 200,6 L200,12 L0,12 Z"
                  fill="hsl(151 100% 45% / 0.25)"
                >
                  <animateTransform
                    attributeName="transform"
                    type="translate"
                    values="-200,0;0,0"
                    dur="3s"
                    repeatCount="indefinite"
                  />
                </path>
                <path
                  d="M0,6 C40,12 60,0 100,6 C140,12 160,0 200,6 L200,12 L0,12 Z"
                  fill="hsl(151 100% 45% / 0.15)"
                >
                  <animateTransform
                    attributeName="transform"
                    type="translate"
                    values="0,0;-200,0"
                    dur="4s"
                    repeatCount="indefinite"
                  />
                </path>
              </svg>
            </div>
          )}

          {/* Atmosphere glow ring */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              boxShadow: isActive && !showPaused
                ? '0 0 30px hsl(151 100% 45% / 0.3), inset 0 0 20px hsl(200 80% 60% / 0.1)'
                : '0 0 15px hsl(200 60% 30% / 0.15)',
            }}
          />
        </div>

        {/* Ring border */}
        <div
          className="absolute inset-0 rounded-full border-2"
          style={{
            borderColor: isActive && !showPaused
              ? 'hsl(151 100% 45% / 0.5)'
              : showPaused
              ? 'hsl(0 0% 30%)'
              : 'hsl(151 80% 40% / 0.3)',
          }}
        />

        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center z-10">
          {isLoading ? (
            <div className="animate-pulse">
              <div className="w-6 h-6 rounded-full bg-white/20 mb-1 mx-auto" />
              <div className="w-12 h-2 bg-white/20 rounded mx-auto" />
            </div>
          ) : isActive && !showPaused ? (
            <>
              <span className="font-mono text-xl font-bold text-white drop-shadow-lg">
                {earned.toFixed(6)}
              </span>
              <span className="text-[10px] text-white/70 uppercase tracking-widest mt-0.5">
                ECOIN
              </span>
            </>
          ) : (
            <>
              <span className="text-base font-bold text-white drop-shadow-lg">
                {showPaused ? 'Continue' : 'Start Mining'}
              </span>
              <span className="text-[10px] text-white/60 mt-0.5">
                {showPaused ? 'Tap to resume' : 'Tap to begin'}
              </span>
            </>
          )}
        </div>
      </button>

      {/* Status chip */}
      <div className={cn(
        'mt-3 px-3 py-1 rounded-full text-xs font-medium border',
        isActive && !showPaused
          ? 'bg-primary/10 text-primary border-primary/20'
          : showPaused
          ? 'bg-warning/10 text-warning border-warning/20'
          : 'bg-muted/30 text-muted-foreground border-border/40'
      )}>
        {isActive && !showPaused ? '⚡ Mining Active' : showPaused ? '⏸ Paused' : '● Ready'}
      </div>
    </div>
  );
});

EarthMiningButton.displayName = 'EarthMiningButton';
