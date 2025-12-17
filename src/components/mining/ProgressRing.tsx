import { memo, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface ProgressRingProps {
  /** Progress percentage 0-100 */
  progress: number;
  /** Size of the ring in pixels */
  size?: number;
  /** Stroke width */
  strokeWidth?: number;
  /** Whether the session is active */
  isActive?: boolean;
  /** Whether the session is paused/expired */
  isPaused?: boolean;
  /** Children to render in center */
  children?: React.ReactNode;
  className?: string;
}

export const ProgressRing = memo(({
  progress,
  size = 220,
  strokeWidth = 8,
  isActive = false,
  isPaused = false,
  children,
  className,
}: ProgressRingProps) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div 
      className={cn('relative', className)} 
      style={{ width: size, height: size }}
    >
      {/* Background glow when active */}
      {isActive && (
        <div 
          className="absolute inset-0 rounded-full"
          style={{
            background: 'radial-gradient(circle, hsl(var(--primary) / 0.15) 0%, transparent 70%)',
          }}
        />
      )}

      {/* SVG Ring */}
      <svg
        width={size}
        height={size}
        className="absolute inset-0 -rotate-90"
      >
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="hsl(var(--muted))"
          strokeWidth={strokeWidth}
          fill="none"
          className="opacity-30"
        />
        
        {/* Progress arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={isPaused ? 'hsl(var(--muted-foreground))' : 'hsl(var(--primary))'}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-1000 ease-linear"
          style={{
            filter: isActive && !isPaused ? 'drop-shadow(0 0 8px hsl(var(--primary) / 0.5))' : undefined,
          }}
        />
      </svg>

      {/* Glass inner circle */}
      <div 
        className={cn(
          'absolute rounded-full',
          'bg-gradient-to-br from-background to-card',
          'border border-border/30',
          'shadow-[inset_0_1px_12px_rgba(255,255,255,0.08),inset_0_-1px_8px_rgba(0,0,0,0.05)]',
          isPaused && 'opacity-70',
        )}
        style={{
          top: strokeWidth + 12,
          left: strokeWidth + 12,
          right: strokeWidth + 12,
          bottom: strokeWidth + 12,
        }}
      >
        {/* Top highlight */}
        <div 
          className="absolute top-3 left-1/2 -translate-x-1/2 w-1/3 h-3 rounded-full bg-white/5 blur-sm"
        />
      </div>

      {/* Center content */}
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  );
});

ProgressRing.displayName = 'ProgressRing';
