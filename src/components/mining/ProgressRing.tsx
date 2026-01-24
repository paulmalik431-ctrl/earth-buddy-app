import { memo } from 'react';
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

/**
 * OPTIMIZED ProgressRing
 * - Removed expensive drop-shadow filter (causes GPU paint on every frame)
 * - Simplified inner circle (removed blur effects)
 * - Uses CSS transform instead of SVG animations
 */
export const ProgressRing = memo(({
  progress,
  size = 200,
  strokeWidth = 6,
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
      {/* SVG Ring - simplified */}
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
          stroke="hsl(var(--border))"
          strokeWidth={strokeWidth}
          fill="none"
          opacity={0.4}
        />
        
        {/* Progress arc - NO expensive drop-shadow */}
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
          className="transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>

      {/* Inner circle - flat, no blur/shadows */}
      <div 
        className={cn(
          'absolute rounded-full bg-card border border-border/50',
          isPaused && 'opacity-80',
        )}
        style={{
          top: strokeWidth + 8,
          left: strokeWidth + 8,
          right: strokeWidth + 8,
          bottom: strokeWidth + 8,
        }}
      />

      {/* Center content */}
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  );
});

ProgressRing.displayName = 'ProgressRing';
