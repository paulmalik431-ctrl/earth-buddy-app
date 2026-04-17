import { useEffect, useState, useCallback, memo, useMemo, lazy, Suspense, useRef } from "react";
import ecoLogo from "@/assets/eco-logo.png";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useMiningState, useMiningTimer } from "@/contexts/MiningContext";
import { RewardAnimation } from "./RewardAnimation";
import { ReferralSuccessAnimation } from "./ReferralSuccessAnimation";
import { ThemeToggle } from "./ThemeToggle";
import { EarthMiningButton } from "./mining/EarthMiningButton";
import { SessionTimer } from "./mining/SessionTimer";
import { useStreakSimple } from "@/hooks/useStreakSimple";
import { Skeleton } from "./ui/skeleton";
import { Shield, Wallet, Bell, Zap, Users, BarChart3 } from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { getCache, setCache, CACHE_KEYS } from "@/lib/cache";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useBoostSubscription } from "@/hooks/useBoostSubscription";
import { cn } from "@/lib/utils";

const ReferralModal = lazy(() => import("./ReferralModal").then(m => ({ default: m.ReferralModal })));
const SpeedTierModal = lazy(() => import("./SpeedTierModal").then(m => ({ default: m.SpeedTierModal })));
const MiningStatsModal = lazy(() => import("./MiningStatsModal").then(m => ({ default: m.MiningStatsModal })));
const StreakRecoveryModal = lazy(() => import("./mining/StreakRecoveryModal").then(m => ({ default: m.StreakRecoveryModal })));


let adManager: typeof import('@/services/adManager').adManager | null = null;
const getAdManager = async () => {
  if (!adManager) { const m = await import('@/services/adManager'); adManager = m.adManager; }
  return adManager;
};

const TimerOrStreakCell = memo(({
  isMining, streak, atRisk, isBroken, onPress
}: {
  isMining: boolean;
  streak: number;
  atRisk: boolean;
  isBroken: boolean;
  onPress: () => void;
}) => {
  const { timeRemaining } = useMiningTimer();

  const formatCompact = (ms: number) => {
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    if (h > 0) return `${h}:${String(m).padStart(2,'0')}`;
    return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  };

  if (isMining) {
    return (
      <div className="text-center bg-primary/10 rounded-xl py-2 border border-primary/20">
        <p className="text-[8px] uppercase tracking-wider text-primary font-semibold">Ends in</p>
        <p className="font-mono text-[13px] font-bold text-primary tabular-nums mt-0.5">
          {formatCompact(timeRemaining)}
        </p>
      </div>
    );
  }

  return (
    <button
      onClick={() => (isBroken || atRisk) && onPress()}
      className={cn(
        "text-center rounded-xl py-2 transition-all w-full",
        isBroken
          ? "bg-amber-500/20 border border-amber-500/40"
          : atRisk
          ? "bg-amber-500/10 border border-amber-500/20"
          : "bg-muted/30"
      )}
    >
      <p className="text-[8px] uppercase tracking-wider text-muted-foreground font-semibold">
        {isBroken ? '⚠️ Streak' : 'Streak'}
      </p>
      <p className={cn(
        "font-mono text-[13px] font-bold tabular-nums mt-0.5",
        isBroken ? "text-red-400" : "text-amber-500"
      )}>
        {streak > 0 ? `🔥 ${streak}d` : '—'}
      </p>
    </button>
  );
});
TimerOrStreakCell.displayName = 'TimerOrStreakCell';

const PiHeaderContent = memo(() => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { isAdmin } = useAdminCheck();
  const { userId, isAuthenticated } = useAuthSession();

  const cachedBalance = useMemo(() => getCache<number>(CACHE_KEYS.DASHBOARD_BALANCE), []);
  const [realBalance, setRealBalance] = useState<number | null>(cachedBalance);
  const [isBalanceLoading, setIsBalanceLoading] = useState(!cachedBalance);
  const [userName, setUserName] = useState('');
  const {
    streak, isBroken, atRisk,
    recoverySecondsLeft, freezesAvailable,
    checkin, fetchStreak,
  } = useStreakSimple();

  const [showRewardAnimation, setShowRewardAnimation] = useState(false);
  const [rewardAmount, setRewardAmount] = useState(0);
  const [showReferralSuccess, setShowReferralSuccess] = useState(false);

  const {
    isMining, isLoading, miningRate, boostMultiplier,
    sessionNumber, isSessionPaused, startMining, refetchBoost,
  } = useMiningState();

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showSpeedModal, setShowSpeedModal] = useState(false);
  const [showMiningStats, setShowMiningStats] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);

  const { isActive: isBoostActive, skipInterstitialAds } = useBoostSubscription();

  const fetchRealBalance = useCallback(async () => {
    if (!userId) { setIsBalanceLoading(false); return; }
    try {
      const { data, error } = await supabase.from('eco_balances').select('balance_points').eq('user_id', userId).maybeSingle();
      if (error) { setIsBalanceLoading(false); return; }
      const balance = Number(data?.balance_points) || 0;
      setRealBalance(balance);
      setCache(CACHE_KEYS.DASHBOARD_BALANCE, balance);
    } catch {} finally { setIsBalanceLoading(false); }
  }, [userId]);

  const fetchUserProfile = useCallback(async () => {
    if (!userId) return;
    try {
      const { data } = await supabase.from('profiles').select('full_name, first_name, last_name').eq('id', userId).maybeSingle();
      if (data) setUserName(data.full_name || `${data.first_name || ''} ${data.last_name || ''}`.trim() || 'User');
    } catch {}
  }, [userId]);

  const isMountedRef = useRef(true);
  useEffect(() => { isMountedRef.current = true; return () => { isMountedRef.current = false; }; }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchRealBalance();
    fetchUserProfile();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    const rt = setTimeout(() => {
      channel = supabase.channel(`balance-${userId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'eco_balances', filter: `user_id=eq.${userId}` }, () => { if (isMountedRef.current) fetchRealBalance(); })
        .subscribe();
    }, 2000);
    const at = setTimeout(async () => { const mgr = await getAdManager(); mgr.initBannerDeferred(500); }, 3000);
    return () => { clearTimeout(rt); clearTimeout(at); if (channel) supabase.removeChannel(channel); getAdManager().then(mgr => mgr.hideBanner()).catch(() => {}); };
  }, [fetchRealBalance, fetchUserProfile]);

  const isActionInProgressRef = useRef(false);

  const handleMiningToggle = async () => {
    if (isMining) { setShowMiningStats(true); return; }
    if (isActionInProgressRef.current) return;
    isActionInProgressRef.current = true;

    // Opportunistic OneSignal link on user tap
    if (isAuthenticated) {
      const median = (window as any).median;
      if (median?.onesignal?.onesignalInfo) {
        try {
          median.onesignal.onesignalInfo((info: any) => {
            const id = info?.oneSignalUserId;
            if (id) {
              supabase.functions.invoke('link-onesignal-user', {
                body: { onesignal_id: id }
              }).catch(() => {});
            }
          });
        } catch {}
      }
    }

    try {
      if (!skipInterstitialAds) {
        const mgr = await getAdManager();
        await mgr.showAdForContext('mining_start');
      }
      await startMining();
      await checkin().catch(() => {});
      const mgr = await getAdManager();
      mgr.resetAdSession();
    } finally { isActionInProgressRef.current = false; }
  };

  const numericBalance = typeof realBalance === 'number' ? realBalance : 0;
  const displayBalance = numericBalance;

  return (
    <div className="bg-background h-[100dvh] flex flex-col overflow-hidden">
      <div className="container-app flex-1 flex flex-col pt-3 safe-top pb-20 gap-3 min-h-0">

        {/* ── HEADER ── */}
        <header className="flex items-center justify-between flex-shrink-0">
          <button
            onClick={() => navigate('/profile')}
            className="flex items-center gap-2.5 active:scale-[0.98] transition-transform touch-manipulation"
          >
            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center overflow-hidden">
              <img src={ecoLogo} alt="Eco" className="w-5 h-5 object-contain" />
            </div>
            <div className="flex flex-col items-start leading-none">
              <span className="text-[15px] font-bold text-foreground tracking-tight">Eco</span>
              {userName && (
                <span className="text-[10px] text-muted-foreground font-medium mt-0.5">
                  {userName.split(' ')[0]}
                </span>
              )}
            </div>
          </button>
          <div className="flex items-center gap-1">
            {isAdmin && (
              <button
                onClick={() => navigate('/admin')}
                className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-muted/50 touch-manipulation"
              >
                <Shield className="w-[18px] h-[18px] text-primary" />
              </button>
            )}
            <button
              onClick={() => navigate('/settings')}
              className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-muted/50 touch-manipulation"
            >
              <Bell className="w-[18px] h-[18px] text-foreground" strokeWidth={1.75} />
            </button>
            <ThemeToggle />
          </div>
        </header>

        {/* ── BALANCE CARD ── */}
        <div className="relative rounded-xl bg-card border border-border/50 overflow-hidden flex-shrink-0">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent" />
          <div className="p-4 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-[0.2em] mb-1">
                ECOIN Balance
              </p>
              {isBalanceLoading ? (
                <Skeleton className="h-8 w-36" />
              ) : (
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono text-[28px] leading-none font-bold tracking-tight tabular-nums text-foreground">
                    {displayBalance.toFixed(6)}
                  </span>
                  <span className="text-[10px] text-muted-foreground font-semibold">ECOIN</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 flex-wrap mt-2">
                {isMining && (
                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20">
                    <span className="relative flex w-1.5 h-1.5">
                      <span className="absolute inset-0 rounded-full bg-primary animate-ping opacity-75" />
                      <span className="relative rounded-full w-1.5 h-1.5 bg-primary" />
                    </span>
                    <span className="text-[9px] font-semibold text-primary">Mining</span>
                  </div>
                )}
                {miningRate > 0 && (
                  <div className="px-2 py-0.5 rounded-full bg-muted/60">
                    <span className="text-[9px] font-medium text-muted-foreground tabular-nums">
                      {miningRate.toFixed(4)}/hr
                    </span>
                  </div>
                )}
                {boostMultiplier > 1 && (
                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/15 border border-primary/25">
                    <Zap className="w-2.5 h-2.5 text-primary" fill="currentColor" />
                    <span className="text-[9px] font-bold text-primary tabular-nums">
                      {boostMultiplier.toFixed(1)}x
                    </span>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={() => navigate('/wallet')}
              className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center active:scale-95 transition-transform touch-manipulation flex-shrink-0"
              aria-label="Wallet"
            >
              <Wallet className="w-[18px] h-[18px]" strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* ── EARTH MINING BUTTON — fills remaining space ── */}
        <div className="flex-1 flex flex-col items-center justify-center min-h-0 gap-3">
          <p className="text-center text-[12px] font-medium text-muted-foreground px-4">
            {isSessionPaused
              ? 'Session 1 complete — tap to start Session 2'
              : isMining
              ? 'Mining in progress'
              : streak > 0
              ? 'Mine today to protect your streak'
              : 'Tap to start earning ECOIN'}
          </p>

          <MiningEarthSection
            isMining={isMining}
            isLoading={isLoading}
            isSessionPaused={isSessionPaused}
            sessionNumber={sessionNumber}
            onTap={handleMiningToggle}
          />
        </div>

        {/* ── BOTTOM DOCK: stats + actions in one row ── */}
        <div className="flex-shrink-0 space-y-2.5">
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-2">
            <div className="text-center">
              <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold mb-0.5">Rate/hr</p>
              <p className="font-mono text-[13px] font-bold text-foreground tabular-nums">
                {miningRate.toFixed(4)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => (isBroken || atRisk) && setShowRecovery(true)}
              className={cn(
                "text-center rounded-xl py-1 transition-all touch-manipulation",
                isBroken
                  ? "bg-amber-500/20 border border-amber-500/40 animate-pulse"
                  : atRisk
                  ? "bg-amber-500/10 border border-amber-500/20"
                  : "border-x border-border/50"
              )}
            >
              <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold mb-0.5">
                {isBroken ? '⚠️ Streak' : 'Streak'}
              </p>
              <p className="font-mono text-[13px] font-bold text-foreground tabular-nums">
                {streak > 0 ? `🔥 ${streak}d` : '—'}
              </p>
            </button>
            <div className="text-center">
              <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold mb-0.5">Session</p>
              <p className="font-mono text-[13px] font-bold text-foreground tabular-nums">
                {sessionNumber}/2
              </p>
            </div>
          </div>

          {/* Actions row */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSpeedModal(true)}
              className={cn(
                "flex-1 h-11 rounded-xl flex items-center justify-center",
                "gap-1.5 text-[11px] font-semibold transition-all",
                "active:scale-[0.97] touch-manipulation border",
                boostMultiplier > 1 || isBoostActive
                  ? "bg-primary/15 border-primary/30 text-primary"
                  : "bg-muted/50 border-border/50 text-foreground"
              )}
              aria-label="Boost"
            >
              <Zap className="w-4 h-4" fill={boostMultiplier > 1 ? "currentColor" : "none"} />
              Boost
            </button>

            <button
              onClick={() => setShowInviteModal(true)}
              className="flex-1 h-11 rounded-xl flex items-center justify-center
                         gap-1.5 text-[11px] font-semibold bg-muted/50
                         border border-border/50 text-foreground
                         active:scale-[0.97] touch-manipulation transition-all"
              aria-label="Invite"
            >
              <Users className="w-4 h-4" />
              Invite
            </button>

            <button
              onClick={() => setShowMiningStats(true)}
              className="flex-1 h-11 rounded-xl flex items-center justify-center
                         gap-1.5 text-[11px] font-semibold bg-muted/50
                         border border-border/50 text-foreground
                         active:scale-[0.97] touch-manipulation transition-all"
              aria-label="Stats"
            >
              <BarChart3 className="w-4 h-4" />
              Stats
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <Suspense fallback={null}>
        {showInviteModal && <ReferralModal open={showInviteModal} onOpenChange={setShowInviteModal} />}
      </Suspense>
      <Suspense fallback={null}>
        {showSpeedModal && (
          <SpeedTierModal
            open={showSpeedModal}
            onOpenChange={setShowSpeedModal}
            currentRate={miningRate}
            onBoostActivated={() => {
              refetchBoost();
              fetchRealBalance();
              setTimeout(refetchBoost, 2000);
            }}
          />
        )}
      </Suspense>
      <Suspense fallback={null}>
        {showMiningStats && (
          <MiningStatsModal
            open={showMiningStats}
            onClose={() => setShowMiningStats(false)}
            onUpgrade={() => { setShowMiningStats(false); setShowSpeedModal(true); }}
          />
        )}
      </Suspense>
      <Suspense fallback={null}>
        {showRecovery && (
          <StreakRecoveryModal
            open={showRecovery}
            onOpenChange={setShowRecovery}
            streakDays={streak}
            recoverySecondsLeft={recoverySecondsLeft}
            freezesAvailable={freezesAvailable}
            ecoinBalance={numericBalance}
            onRecovered={() => {
              fetchStreak();
              fetchRealBalance();
              setShowRecovery(false);
            }}
          />
        )}
      </Suspense>
      <RewardAnimation show={showRewardAnimation} amount={rewardAmount} onComplete={() => { setShowRewardAnimation(false); fetchRealBalance(); }} />
      <ReferralSuccessAnimation show={showReferralSuccess} onComplete={() => setShowReferralSuccess(false)} />
    </div>
  );
});

PiHeaderContent.displayName = 'PiHeaderContent';

// Isolated subtree that subscribes to MiningTimerContext.
// Re-renders every second WITHOUT cascading into PiHeader.
interface MiningEarthSectionProps {
  isMining: boolean;
  isLoading: boolean;
  isSessionPaused: boolean;
  sessionNumber: 1 | 2;
  onTap: () => void;
}
const MiningEarthSection = memo(({ isMining, isLoading, isSessionPaused, sessionNumber, onTap }: MiningEarthSectionProps) => {
  const { timeRemaining, liveEarnings, getProgress } = useMiningTimer();
  const sessionExpired = isMining && timeRemaining <= 0;
  const progress = getProgress();
  return (
    <>
      <EarthMiningButton
        isActive={isMining}
        isPaused={sessionExpired || isSessionPaused}
        isLoading={isLoading}
        progress={progress}
        earned={liveEarnings}
        sessionNumber={sessionNumber}
        onTap={onTap}
      />
      {isMining && !sessionExpired && !isSessionPaused && (
        <SessionTimer timeRemaining={timeRemaining} isActive={true} className="py-1" />
      )}
    </>
  );
});
MiningEarthSection.displayName = 'MiningEarthSection';

export { PiHeaderContent as PiHeader };
