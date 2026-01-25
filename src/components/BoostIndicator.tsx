/**
 * BoostIndicator - Shows current mining boost status
 * 
 * Displays when boost is active with countdown timer
 */

import { Zap } from 'lucide-react';
import { useMiningBoost } from '@/hooks/useMiningBoost';

export const BoostIndicator = () => {
  const { boostStatus, formatTimeRemaining } = useMiningBoost();

  if (!boostStatus.active) {
    return null;
  }

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 bg-primary/20 text-primary rounded-full text-sm font-medium animate-pulse">
      <Zap className="w-4 h-4" />
      <span>+{((boostStatus.multiplier - 1) * 100).toFixed(0)}%</span>
      <span className="text-xs opacity-80">{formatTimeRemaining()}</span>
    </div>
  );
};
