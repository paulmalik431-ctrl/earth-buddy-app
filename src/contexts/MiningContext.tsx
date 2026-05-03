import { createContext, useContext, ReactNode, useMemo } from 'react';
import { useMiningSession } from '@/hooks/useMiningSession';

interface MiningStateContextType {
  isMining: boolean;
  isLoading: boolean;
  miningRate: number;
  boostMultiplier: number;
  sessionNumber: 1 | 2;
  isSessionPaused: boolean;
  startMining: () => Promise<boolean>;
  stopMining: () => Promise<void>;
  refetchBoost: () => void;
}

interface MiningTimerContextType {
  timeRemaining: number;
  liveEarnings: number;
  formatTimeRemaining: () => string;
  getProgress: () => number;
}

const MiningStateContext = createContext<MiningStateContextType | undefined>(undefined);
const MiningTimerContext = createContext<MiningTimerContextType | undefined>(undefined);

interface MiningProviderProps {
  children: ReactNode;
  onReward?: (amount: number) => void;
  onStreakUpdate?: (newStreak: number) => void;
}

export function MiningProvider({ children, onReward, onStreakUpdate }: MiningProviderProps) {
  const session = useMiningSession(onReward, onStreakUpdate);

  // State that changes rarely — memoized so consumers don't re-render every tick
  const stateValue = useMemo<MiningStateContextType>(() => ({
    isMining: session.isMining,
    isLoading: session.isLoading,
    miningRate: session.miningRate,
    boostMultiplier: session.boostMultiplier,
    sessionNumber: session.sessionNumber,
    isSessionPaused: session.isSessionPaused,
    startMining: session.startMining,
    stopMining: session.stopMining,
    refetchBoost: session.refetchBoost,
  }), [
    session.isMining,
    session.isLoading,
    session.miningRate,
    session.boostMultiplier,
    session.sessionNumber,
    session.isSessionPaused,
    session.startMining,
    session.stopMining,
    session.refetchBoost,
  ]);

  // Timer values change every second — kept in a separate context
  const timerValue: MiningTimerContextType = {
    timeRemaining: session.timeRemaining,
    liveEarnings: session.liveEarnings,
    formatTimeRemaining: session.formatTimeRemaining,
    getProgress: session.getProgress,
  };

  return (
    <MiningStateContext.Provider value={stateValue}>
      <MiningTimerContext.Provider value={timerValue}>
        {children}
      </MiningTimerContext.Provider>
    </MiningStateContext.Provider>
  );
}

export function useMiningState() {
  const ctx = useContext(MiningStateContext);
  if (!ctx) throw new Error('useMiningState must be used within MiningProvider');
  return ctx;
}

export function useMiningTimer() {
  const ctx = useContext(MiningTimerContext);
  if (!ctx) throw new Error('useMiningTimer must be used within MiningProvider');
  return ctx;
}

// Backward compat — combines both contexts
export function useMining() {
  return { ...useMiningState(), ...useMiningTimer() };
}
