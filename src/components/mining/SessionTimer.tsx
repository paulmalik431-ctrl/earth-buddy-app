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
    <div className={cn('text-center', className)}>
      {/* Label */}
      <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
        Time Remaining
      </div>
      
      {/* Timer digits - monospace for stability */}
      <div className="font-mono text-4xl font-bold text-foreground tracking-tight">
        <span className="inline-block w-[1.2em] text-center">{time.hours}</span>
        <span className="text-muted-foreground mx-0.5">:</span>
        <span className="inline-block w-[1.2em] text-center">{time.minutes}</span>
        <span className="text-muted-foreground mx-0.5">:</span>
        <span className="inline-block w-[1.2em] text-center">{time.seconds}</span>
      </div>
    </div>
  );
});

SessionTimer.displayName = 'SessionTimer';
