import { createContext, useContext, ReactNode } from 'react';
import { useMiningSession } from '@/hooks/useMiningSession';

interface MiningContextType {
  isMining: boolean;
  isLoading: boolean;
  timeRemaining: number;
  liveEarnings: number;
  miningRate: number;
  boostMultiplier: number;
  sessionNumber: 1 | 2;
  isSessionPaused: boolean;
  formatTimeRemaining: () => string;
  getProgress: () => number;
  startMining: () => Promise<void>;
  stopMining: () => Promise<void>;
}

const MiningContext = createContext<MiningContextType | undefined>(undefined);

interface MiningProviderProps {
  children: ReactNode;
  onReward?: (amount: number) => void;
  onStreakUpdate?: (newStreak: number) => void;
}

export function MiningProvider({ children, onReward, onStreakUpdate }: MiningProviderProps) {
  const miningSession = useMiningSession(onReward, onStreakUpdate);

  return (
    <MiningContext.Provider value={miningSession}>
      {children}
    </MiningContext.Provider>
  );
}

export function useMining() {
  const context = useContext(MiningContext);
  if (!context) {
    throw new Error('useMining must be used within MiningProvider');
  }
  return context;
}
