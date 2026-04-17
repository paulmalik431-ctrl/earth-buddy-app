import { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Shield, Play, Coins, Flame, Clock } from 'lucide-react';
import { admobService } from '@/services/admobService';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface StreakRecoveryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  streakDays: number;
  recoverySecondsLeft: number;
  freezesAvailable: number;
  ecoinBalance: number;
  onRecovered: () => void;
}

type RecoveryState = 'idle' | 'loading' | 'success';
type RecoveryMethod = '' | 'ad' | 'ecoin' | 'freeze';

export function StreakRecoveryModal({
  open,
  onOpenChange,
  streakDays,
  recoverySecondsLeft,
  freezesAvailable,
  ecoinBalance,
  onRecovered,
}: StreakRecoveryModalProps) {
  const [state, setState] = useState<RecoveryState>('idle');
  const [method, setMethod] = useState<RecoveryMethod>('');
  const { toast } = useToast();

  const hoursLeft = Math.floor(recoverySecondsLeft / 3600);
  const minsLeft = Math.floor((recoverySecondsLeft % 3600) / 60);
  const canAffordEcoin = ecoinBalance >= 0.1;

  const recover = async (type: 'ad' | 'ecoin' | 'freeze') => {
    setState('loading');
    setMethod(type);
    try {
      if (type === 'ad') {
        await admobService.showInterstitialAd();
        const { data, error } = await supabase.rpc(
          'streak_recover_by_ad' as any,
          { p_timezone: 'Africa/Nairobi' }
        );
        if (error || (data as any)?.error) throw new Error(
          (data as any)?.error || error?.message
        );
      } else if (type === 'ecoin') {
        const { data, error } = await supabase.rpc(
          'streak_recover_by_ecoin' as any,
          { p_timezone: 'Africa/Nairobi' }
        );
        if (error || (data as any)?.error) throw new Error(
          (data as any)?.error || error?.message
        );
      } else {
        const { data, error } = await supabase.rpc(
          'streak_use_freeze' as any,
          { p_timezone: 'Africa/Nairobi' }
        );
        if (error || (data as any)?.error) throw new Error(
          (data as any)?.error || error?.message
        );
      }

      setState('success');
      onRecovered();

      setTimeout(() => {
        onOpenChange(false);
        setState('idle');
      }, 1800);
    } catch (err: any) {
      toast({
        title: 'Recovery failed',
        description: err.message || 'Please try again',
        variant: 'destructive',
      });
      setState('idle');
    }
  };

  if (state === 'success') {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="rounded-t-3xl">
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className="text-6xl animate-bounce">🔥</div>
            <h3 className="text-xl font-bold text-foreground">Streak Saved!</h3>
            <p className="text-sm text-muted-foreground">
              Your {streakDays + 1}-day streak continues
            </p>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-3xl">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-500" />
            Save Your Streak
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-4 py-4">
          {/* Streak at risk banner */}
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30">
            <Flame className="w-8 h-8 text-amber-500 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-bold text-foreground">
                {streakDays}-day streak at risk!
              </p>
              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                <Clock className="w-3 h-3" />
                {hoursLeft > 0 ? `${hoursLeft}h ${minsLeft}m` : `${minsLeft}m`} left to recover
              </p>
            </div>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            You missed yesterday. Recover now to keep your streak going.
          </p>

          {/* Option 1: Watch ad */}
          <button
            onClick={() => recover('ad')}
            disabled={state === 'loading'}
            className={cn(
              "w-full p-4 rounded-2xl border text-left transition-all",
              "active:scale-[0.98] touch-manipulation",
              "bg-primary/8 border-primary/25 hover:bg-primary/15",
              state === 'loading' && method === 'ad' && "opacity-70"
            )}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center flex-shrink-0">
                {state === 'loading' && method === 'ad' ? (
                  <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Play className="w-5 h-5 text-primary" fill="currentColor" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-foreground">Watch Ad</p>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/20 text-primary">FREE</span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Watch a short ad to recover your streak instantly
                </p>
              </div>
            </div>
          </button>

          {/* Option 2: Use freeze shield */}
          <button
            onClick={() => recover('freeze')}
            disabled={state === 'loading' || freezesAvailable === 0}
            className={cn(
              "w-full p-4 rounded-2xl border text-left transition-all",
              "active:scale-[0.98] touch-manipulation",
              freezesAvailable > 0
                ? "bg-blue-500/8 border-blue-500/25 hover:bg-blue-500/15"
                : "bg-muted/30 border-border/30 opacity-50 cursor-not-allowed"
            )}
          >
            <div className="flex items-center gap-3">
              <div className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0",
                freezesAvailable > 0 ? "bg-blue-500/15" : "bg-muted"
              )}>
                {state === 'loading' && method === 'freeze' ? (
                  <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Shield className={cn("w-5 h-5", freezesAvailable > 0 ? "text-blue-500" : "text-muted-foreground")} />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-foreground">Use Streak Shield</p>
                  <span className={cn(
                    "text-[10px] font-bold px-2 py-0.5 rounded-full",
                    freezesAvailable > 0
                      ? "bg-blue-500/15 text-blue-500"
                      : "bg-muted text-muted-foreground"
                  )}>
                    {freezesAvailable} left
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {freezesAvailable > 0
                    ? 'Use one of your earned streak shields'
                    : 'Earn shields by hitting 7, 30, 100 day milestones'}
                </p>
              </div>
            </div>
          </button>

          {/* Option 3: Spend ECOIN */}
          <button
            onClick={() => recover('ecoin')}
            disabled={state === 'loading' || !canAffordEcoin}
            className={cn(
              "w-full p-4 rounded-2xl border text-left transition-all",
              "active:scale-[0.98] touch-manipulation",
              canAffordEcoin
                ? "bg-amber-500/8 border-amber-500/25 hover:bg-amber-500/15"
                : "bg-muted/30 border-border/30 opacity-50 cursor-not-allowed"
            )}
          >
            <div className="flex items-center gap-3">
              <div className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0",
                canAffordEcoin ? "bg-amber-500/15" : "bg-muted"
              )}>
                {state === 'loading' && method === 'ecoin' ? (
                  <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Coins className={cn("w-5 h-5", canAffordEcoin ? "text-amber-500" : "text-muted-foreground")} />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-foreground">Spend ECOIN</p>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500">
                    0.1 ECOIN
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {canAffordEcoin
                    ? `Balance: ${ecoinBalance.toFixed(4)} ECOIN`
                    : `Need 0.1 ECOIN — you have ${ecoinBalance.toFixed(4)}`}
                </p>
              </div>
            </div>
          </button>

          <p className="text-[10px] text-muted-foreground text-center pt-2">
            Shields are earned at 7, 30, 100, 200 & 365-day milestones
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
