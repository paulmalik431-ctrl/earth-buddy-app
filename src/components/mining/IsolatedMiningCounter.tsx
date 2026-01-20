/**
 * IsolatedMiningCounter - Tiny component for mining updates
 * 
 * This component handles the per-second updates in isolation
 * to prevent the entire screen from re-rendering every second.
 * 
 * Uses requestAnimationFrame for smoother updates and cleanup.
 */

import { memo, useEffect, useRef, useState } from 'react';

interface MiningCounterProps {
  /** Session start time ISO string */
  startedAt: string;
  /** Session end time ISO string */
  endsAt: string;
  /** Base hourly rate (before boost) */
  baseRate: number;
  /** Boost multiplier */
  boostMultiplier: number;
  /** Whether mining is active */
  isActive: boolean;
  /** Render function to display the earnings */
  children: (earnings: number, formatted: string) => React.ReactNode;
}

/**
 * Format earnings with 6 decimal places efficiently
 * Pre-computed formatter to avoid recreation on every render
 */
const formatEarnings = (value: number): string => {
  return value.toFixed(6);
};

export const IsolatedMiningCounter = memo(function IsolatedMiningCounter({
  startedAt,
  endsAt,
  baseRate,
  boostMultiplier,
  isActive,
  children,
}: MiningCounterProps) {
  const [earnings, setEarnings] = useState(0);
  const rafRef = useRef<number>(0);
  const lastUpdateRef = useRef<number>(0);

  useEffect(() => {
    if (!isActive || !startedAt) {
      setEarnings(0);
      return;
    }

    const startTime = new Date(startedAt).getTime();
    const endTime = new Date(endsAt).getTime();

    // Update function - runs on RAF
    const updateEarnings = () => {
      const now = Date.now();
      
      // Only update state every second to reduce renders
      if (now - lastUpdateRef.current < 1000) {
        rafRef.current = requestAnimationFrame(updateEarnings);
        return;
      }
      
      lastUpdateRef.current = now;
      
      // Calculate earnings
      const elapsed = Math.max(0, now - startTime);
      const remaining = Math.max(0, endTime - now);
      
      if (remaining > 0) {
        const elapsedHours = elapsed / (1000 * 60 * 60);
        const currentEarnings = baseRate * elapsedHours * boostMultiplier;
        setEarnings(currentEarnings);
        rafRef.current = requestAnimationFrame(updateEarnings);
      }
    };

    // Start the animation loop
    rafRef.current = requestAnimationFrame(updateEarnings);

    // Cleanup on unmount or dependency change
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [isActive, startedAt, endsAt, baseRate, boostMultiplier]);

  return <>{children(earnings, formatEarnings(earnings))}</>;
});

/**
 * Mining Timer - Isolated countdown component
 */
interface MiningTimerProps {
  endsAt: string;
  isActive: boolean;
  onComplete?: () => void;
  children: (remaining: number, formatted: string) => React.ReactNode;
}

/**
 * Format time remaining as HH:MM:SS
 */
const formatTimeRemaining = (ms: number): string => {
  if (ms <= 0) return '00:00:00';
  
  const hours = Math.floor(ms / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((ms % (1000 * 60)) / 1000);
  
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

export const IsolatedMiningTimer = memo(function IsolatedMiningTimer({
  endsAt,
  isActive,
  onComplete,
  children,
}: MiningTimerProps) {
  const [remaining, setRemaining] = useState(0);
  const rafRef = useRef<number>(0);
  const lastUpdateRef = useRef<number>(0);
  const completedRef = useRef(false);

  useEffect(() => {
    if (!isActive || !endsAt) {
      setRemaining(0);
      return;
    }

    const endTime = new Date(endsAt).getTime();
    completedRef.current = false;

    const updateTimer = () => {
      const now = Date.now();
      
      // Only update state every second
      if (now - lastUpdateRef.current < 1000) {
        rafRef.current = requestAnimationFrame(updateTimer);
        return;
      }
      
      lastUpdateRef.current = now;
      
      const timeLeft = Math.max(0, endTime - now);
      setRemaining(timeLeft);
      
      if (timeLeft > 0) {
        rafRef.current = requestAnimationFrame(updateTimer);
      } else if (!completedRef.current) {
        completedRef.current = true;
        onComplete?.();
      }
    };

    rafRef.current = requestAnimationFrame(updateTimer);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [isActive, endsAt, onComplete]);

  return <>{children(remaining, formatTimeRemaining(remaining))}</>;
});
