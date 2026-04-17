import { memo, useEffect, useState, useRef } from 'react';
import { cn } from '@/lib/utils';

interface SessionTimerProps {
  /** Time remaining in milliseconds */
  timeRemaining: number;
  /** Whether the session is active */
  isActive?: boolean;
  className?: string;
}

/**
 * SessionTimer - Updates only itself, not the parent component
 * Uses requestAnimationFrame for smooth updates without causing re-renders
 */
export const SessionTimer = memo(({ 
  timeRemaining: initialTime, 
  isActive = true,
  className 
}: SessionTimerProps) => {
  const [displayTime, setDisplayTime] = useState(initialTime);
  const timeRef = useRef(initialTime);
  const lastUpdateRef = useRef(Date.now());

  // Sync with prop changes
  useEffect(() => {
    timeRef.current = initialTime;
    setDisplayTime(initialTime);
    lastUpdateRef.current = Date.now();
  }, [initialTime]);

  // Independent countdown - updates every second without re-rendering parent
  useEffect(() => {
    if (!isActive) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const elapsed = now - lastUpdateRef.current;
      lastUpdateRef.current = now;
      
      timeRef.current = Math.max(0, timeRef.current - elapsed);
      setDisplayTime(timeRef.current);
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive]);

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return {
      hours: hours.toString().padStart(2, '0'),
      minutes: minutes.toString().padStart(2, '0'),
      seconds: seconds.toString().padStart(2, '0'),
    };
  };

  const time = formatTime(displayTime);

  return (
    <div className={cn('flex items-center justify-center gap-2', className)}>
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
        Ends in
      </span>
      <span className="font-mono text-2xl font-bold text-foreground tabular-nums tracking-tight">
        {time.hours}:{time.minutes}:{time.seconds}
      </span>
    </div>
  );
});

SessionTimer.displayName = 'SessionTimer';
