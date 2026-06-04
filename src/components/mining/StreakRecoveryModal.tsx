import { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Shield, Play, Coins, Flame, Clock, AlertTriangle } from 'lucide-react';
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

type AdStatus = 'idle' | 'loading' | 'unavailable' | 'dismissed' | 'error' | 'success';

export function StreakRecoveryModal({
  open, onOpenChange, streakDays,
  recoverySecondsLeft, freezesAvailable,
  ecoinBalance, onRecovered,
}: StreakRecoveryModalProps) {
  const [loading, setLoading] = useState<'ad' | 'ecoin' | 'freeze' | null>(null);
  const [adStatus, setAdStatus] = useState<AdStatus>('idle');
  const [success, setSuccess] = useState(false);
  const { toast } = useToast();

  const hoursLeft = Math.floor(recoverySecondsLeft / 3600);
  const minsLeft = Math.floor((recoverySecondsLeft % 3600) / 60);
  const canAfford = ecoinBalance >= 0.1;
  const windowExpired = recoverySecondsLeft <= 0;

  const callRecoverRpc = async (
    fn: 'streak_recover_by_ad' | 'streak_recover_by_ecoin' | 'streak_use_freeze'
  ) => {
    const { data, error } = await supabase.rpc(
      fn as any, { p_timezone: 'Africa/Nairobi' }
    );
    const result = data as any;
    if (error || result?.error) {
      throw new Error(result?.error || error?.message);
    }
  };

  const finishSuccess = () => {
    setSuccess(true);
    onRecovered();
    setTimeout(() => {
      setSuccess(false);
      setAdStatus('idle');
      onOpenChange(false);
    }, 1800);
  };

  const handleWatchAd = async () => {
    setLoading('ad');
    setAdStatus('loading');

    try {
      const w: any = typeof window !== 'undefined' ? window : {};
      const medianAvailable = !!w.median?.admob?.showRewarded;

      if (!medianAvailable) {
        setAdStatus('unavailable');
        setLoading(null);
        return;
      }

      const result = await new Promise<boolean>((resolve) => {
        const timeout = setTimeout(() => resolve(false), 30000);
        w.median.admob.showRewarded({
          onReward: () => { clearTimeout(timeout); resolve(true); },
          onDismiss: () => { clearTimeout(timeout); resolve(false); },
          onError: () => { clearTimeout(timeout); resolve(false); },
        });
      });

      if (result) {
        await callRecoverRpc('streak_recover_by_ad');
        setAdStatus('success');
        finishSuccess();
      } else {
        setAdStatus('dismissed');
      }
    } catch {
      setAdStatus('error');
    } finally {
      setLoading(null);
    }
  };

  const handleSpendEcoin = async () => {
    setLoading('ecoin');
    try {
      await callRecoverRpc('streak_recover_by_ecoin');
      finishSuccess();
    } catch (e: any) {
      toast({
        title: 'Could not spend ECOIN',
        description: e.message || 'Please try again',
        variant: 'destructive',
      });
    } finally { setLoading(null); }
  };

  const handleUseFreeze = async () => {
    setLoading('freeze');
    try {
      await callRecoverRpc('streak_use_freeze');
      finishSuccess();
    } catch (e: any) {
      toast({
        title: 'Could not use shield',
        description: e.message || 'Please try again',
        variant: 'destructive',
      });
    } finally { setLoading(null); }
  };

  if (success) return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-3xl border-t border-border/50">
        <div className="flex flex-col items-center py-10">
          <div className="text-6xl mb-4 animate-bounce">🔥</div>
          <h3 className="text-xl font-bold text-foreground">Streak Saved!</h3>
          <p className="text-sm text-muted-foreground mt-2">
            Your {streakDays + 1}-day streak continues
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-3xl border-t border-border/50 max-h-[90vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500" />
            Save Your Streak
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-3 py-4">
          {/* At-risk / expired banner */}
          {windowExpired ? (
            <div className="flex items-start gap-3 p-3 rounded-xl bg-red-500/10 border border-red-500/25">
              <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-bold text-foreground">Recovery window expired</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  You can no longer recover this streak. Start a new one today.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25">
              <Clock className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-bold text-foreground">
                  {streakDays}-day streak at risk!
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {hoursLeft > 0
                    ? `${hoursLeft}h ${minsLeft}m`
                    : `${minsLeft}m`} left to recover
                </p>
              </div>
            </div>
          )}

          {/* Ad status messages */}
          {adStatus === 'unavailable' && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-600 dark:text-amber-400">
              Ad not available right now. Try again in a few minutes or use a Shield.
            </div>
          )}
          {adStatus === 'dismissed' && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-600 dark:text-amber-400">
              Ad was closed early. Watch the full ad to recover your streak.
            </div>
          )}
          {adStatus === 'error' && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-500">
              Could not load ad. Please check your connection and try again.
            </div>
          )}
          {adStatus === 'success' && (
            <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/25 text-xs text-green-500">
              Streak saved! Keep it going tomorrow.
            </div>
          )}

          {/* Watch Ad */}
          <button
            onClick={handleWatchAd}
            disabled={!!loading || windowExpired}
            className="w-full p-4 rounded-2xl bg-primary/8 border border-primary/25 text-left active:scale-[0.98] touch-manipulation transition-all hover:bg-primary/15 disabled:opacity-60"
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-primary/20 flex items-center justify-center">
                {loading === 'ad'
                  ? <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  : <Play className="w-5 h-5 text-primary" fill="currentColor" />}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-foreground">Watch Ad</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-primary/20 text-primary">
                    FREE
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Watch a short ad to recover instantly
                </p>
              </div>
            </div>
          </button>

          {/* Use Freeze Shield */}
          <button
            onClick={handleUseFreeze}
            disabled={!!loading || freezesAvailable === 0 || windowExpired}
            className={cn(
              "w-full p-4 rounded-2xl text-left",
              "active:scale-[0.98] touch-manipulation transition-all",
              freezesAvailable > 0 && !windowExpired
                ? "bg-blue-500/8 border border-blue-500/25 hover:bg-blue-500/15"
                : "bg-muted/30 border border-border/30 opacity-40 cursor-not-allowed"
            )}
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-500/20 flex items-center justify-center">
                {loading === 'freeze'
                  ? <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  : <Shield className="w-5 h-5 text-blue-500" fill="currentColor" />}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-foreground">Use Shield</span>
                  <span className={cn(
                    "text-[10px] font-bold px-1.5 py-0.5 rounded",
                    freezesAvailable > 0
                      ? "bg-blue-500/15 text-blue-500"
                      : "bg-muted text-muted-foreground"
                  )}>
                    {freezesAvailable} left
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {freezesAvailable > 0
                    ? 'Use one earned streak shield'
                    : 'Earn shields at 7, 30, 100 day milestones'}
                </p>
              </div>
            </div>
          </button>

          {/* Spend ECOIN */}
          <button
            onClick={handleSpendEcoin}
            disabled={!!loading || !canAfford || windowExpired}
            className={cn(
              "w-full p-4 rounded-2xl text-left",
              "active:scale-[0.98] touch-manipulation transition-all",
              canAfford && !windowExpired
                ? "bg-amber-500/8 border border-amber-500/25 hover:bg-amber-500/15"
                : "bg-muted/30 border border-border/30 opacity-40 cursor-not-allowed"
            )}
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500/20 flex items-center justify-center">
                {loading === 'ecoin'
                  ? <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                  : <Coins className="w-5 h-5 text-amber-500" />}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-foreground">Spend ECOIN</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500">
                    0.1 ECOIN
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {canAfford
                    ? `Balance: ${ecoinBalance.toFixed(4)} ECOIN`
                    : `Need 0.1 ECOIN (have ${ecoinBalance.toFixed(4)})`}
                </p>
              </div>
            </div>
          </button>

          <p className="text-[11px] text-center text-muted-foreground pt-2">
            Shields earned at 7 · 30 · 100 · 200 · 365 days
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
