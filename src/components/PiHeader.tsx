import { useEffect, useState, useCallback, memo, useMemo, useRef, lazy, Suspense } from "react";
import ecoLogoAsset from "@/assets/eco-logo.png.asset.json";
import { supabase } from "@/integrations/supabase/client";

import { useMiningState, useMiningTimer } from "@/contexts/MiningContext";
import { ThemeToggle } from "./ThemeToggle";
import { EarthMiningButton } from "./mining/EarthMiningButton";

import { useStreakSimple } from "@/hooks/useStreakSimple";
import { Skeleton } from "./ui/skeleton";
import { Shield, Wallet, Bell, Users, BarChart3, Zap } from "lucide-react";
import { Button } from "./ui/button";
import { useNavigate } from "react-router-dom";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { getUserCache, setUserCache, CACHE_KEYS } from "@/lib/cache";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useBoostSubscription } from "@/hooks/useBoostSubscription";
import { cn } from "@/lib/utils";
import { GreenActionsCard } from "./GreenActionsCard";
import { GreenJourneyCard } from "./GreenJourneyCard";
import { TreePlantingCard } from "./TreePlantingCard";
import { useTodayEarnings } from "@/hooks/useTodayEarnings";

// Lazy-load heavy modals — they only load when first opened, keeping
// initial PiHeader bundle smaller and faster to paint.
const ReferralModal = lazy(() => import("./ReferralModal").then(m => ({ default: m.ReferralModal })));
const SpeedTierModal = lazy(() => import("./SpeedTierModal").then(m => ({ default: m.SpeedTierModal })));
const MiningStatsModal = lazy(() => import("./MiningStatsModal").then(m => ({ default: m.MiningStatsModal })));
const StreakRecoveryModal = lazy(() => import("./mining/StreakRecoveryModal").then(m => ({ default: m.StreakRecoveryModal })));


let adManager: typeof import('@/services/adManager').adManager | null = null;
const getAdManager = async () => {
  if (!adManager) { const m = await import('@/services/adManager'); adManager = m.adManager; }
  return adManager;
};

const ecoLogo = ecoLogoAsset.url;

const PiHeaderContent = memo(() => {
  
  const navigate = useNavigate();
  const { isAdmin } = useAdminCheck();
  const { userId, isAuthenticated } = useAuthSession();

  const cachedBalance = useMemo(() => getUserCache<number>(userId, CACHE_KEYS.DASHBOARD_BALANCE), [userId]);
  const [realBalance, setRealBalance] = useState<number | null>(cachedBalance);
  const [isBalanceLoading, setIsBalanceLoading] = useState(cachedBalance === null);
  const [userName, setUserName] = useState('');
  const {
    streak, isBroken, canRecover, recoverySecondsLeft,
    freezesAvailable, atRisk, isLoading: isStreakLoading,
    checkin, fetchStreak,
  } = useStreakSimple();

  const {
    isMining, isLoading, miningRate, boostMultiplier,
    sessionNumber, isSessionPaused, startMining, refetchBoost,
  } = useMiningState();

  // Bug 1 fix: TODAY counter must reflect actual earnings filtered by Nairobi
  // calendar day, not the per-hour mining rate (which previously rendered as a
  // misleading 24,000+ when scaled across an unrelated lifetime aggregation).
  const { todayEarnings, refetch: refetchTodayEarnings } = useTodayEarnings();

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showSpeedModal, setShowSpeedModal] = useState(false);
  const [showMiningStats, setShowMiningStats] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);

  const { isActive: isBoostActive, skipInterstitialAds } = useBoostSubscription();

  const fetchRealBalance = useCallback(async () => {
    if (!userId) { setIsBalanceLoading(false); return; }
    const requestUserId = userId;
    try {
      const { data, error } = await supabase.from('eco_balances').select('balance_points').eq('user_id', requestUserId).maybeSingle();
      if (error) { setIsBalanceLoading(false); return; }
      // Guard: ignore stale response if user switched mid-flight
      if (requestUserId !== userId) return;
      const balance = Number(data?.balance_points) || 0;
      setRealBalance(balance);
      setUserCache(requestUserId, CACHE_KEYS.DASHBOARD_BALANCE, balance);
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

  // Fix 5: refresh streak ~1.5s after a mining session ends
  const prevIsMiningRef = useRef(isMining);
  useEffect(() => {
    if (prevIsMiningRef.current === true && isMining === false) {
      const t = setTimeout(() => {
        void fetchStreak();
        void refetchTodayEarnings();
        void fetchRealBalance();
      }, 1500);
      prevIsMiningRef.current = isMining;
      return () => clearTimeout(t);
    }
    prevIsMiningRef.current = isMining;
  }, [isMining, fetchStreak, refetchTodayEarnings, fetchRealBalance]);

  // When the authenticated user changes, immediately reset balance to that
  // user's cached value (or null) — never show the previous user's balance.
  useEffect(() => {
    const c = userId ? getUserCache<number>(userId, CACHE_KEYS.DASHBOARD_BALANCE) : null;
    setRealBalance(c);
    setIsBalanceLoading(c === null && !!userId);
    setUserName('');
  }, [userId]);

  useEffect(() => {
    if (!isAuthenticated) return;
    // Defer data fetches so React finishes painting first
    const t = setTimeout(() => {
      fetchRealBalance();
      fetchUserProfile();
    }, 50);
    let channel: ReturnType<typeof supabase.channel> | null = null;
    const rt = setTimeout(() => {
      channel = supabase.channel(`balance-${userId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'eco_balances', filter: `user_id=eq.${userId}` }, () => { if (isMountedRef.current) fetchRealBalance(); })
        .subscribe();
    }, 2000);
    return () => { clearTimeout(t); clearTimeout(rt); if (channel) supabase.removeChannel(channel); };
  }, [fetchRealBalance, fetchUserProfile, isAuthenticated, userId]);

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
      const started = await startMining();
      if (started) {
        await checkin().catch(() => {});
        const mgr = await getAdManager();
        mgr.resetAdSession();
      }
    } finally { isActionInProgressRef.current = false; }
  };

  const numericBalance = typeof realBalance === 'number' ? realBalance : 0;
  const displayBalance = numericBalance;

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden bg-background safe-top pb-[var(--page-bottom-space)]">
      <div className="app-scroll-content pt-4 flex flex-col gap-3">

        {/* Header — Eco brand + bell + theme */}
        <header className="flex items-center justify-between flex-shrink-0">
          <button
            onClick={() => navigate('/profile')}
            className="flex items-center gap-2.5 active:scale-[0.98] transition-transform"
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
              <Button variant="ghost" size="icon" className="w-9 h-9" onClick={() => navigate('/admin')} title="Admin">
                <Shield className="w-[18px] h-[18px] text-primary" />
              </Button>
            )}
            <Button variant="ghost" size="icon" className="w-9 h-9" onClick={() => navigate('/settings')} title="Notifications">
              <Bell className="w-[18px] h-[18px] text-foreground" strokeWidth={1.75} />
            </Button>
            <ThemeToggle />
          </div>
        </header>

        {/* BALANCE HERO — dark card with primary top accent */}
        <div className="relative rounded-xl bg-card border border-border/50 overflow-hidden flex-shrink-0">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent" />
          <div className="p-4">
            <div className="flex items-start justify-between mb-2">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-[0.2em]">
                ECOIN Balance
              </p>
              <button
                onClick={() => navigate('/wallet')}
                className="w-9 h-9 -mt-1 -mr-1 rounded-lg bg-primary/10 text-primary flex items-center justify-center active:scale-95 transition-transform touch-manipulation"
                aria-label="Wallet"
              >
                <Wallet className="w-[18px] h-[18px]" strokeWidth={2} />
              </button>
            </div>

            {isBalanceLoading ? (
              <Skeleton className="h-9 w-44 mb-2" />
            ) : (
              <div className="flex items-baseline gap-1.5 mb-2">
                <span
                  key={displayBalance}
                  className="font-mono text-[34px] leading-none font-bold tracking-tight tabular-nums text-foreground animate-fade-in"
                >
                  {displayBalance.toFixed(6)}
                </span>
                <span className="text-[11px] text-muted-foreground font-semibold">ECOIN</span>
              </div>
            )}

          </div>
        </div>

        {/* At-risk streak warning */}
        {atRisk && !isBroken && (
          <div className="flex items-center gap-2 px-4 py-2 bg-orange-500/10 border border-orange-500/30 rounded-xl text-sm text-orange-400">
            <span>⚠</span>
            <span>Complete a session today to keep your streak!</span>
          </div>
        )}

        {/* DEDICATED STREAK ROW */}
        <button
          onClick={() => (isBroken || atRisk) && setShowRecovery(true)}
          className={cn(
            "flex items-center justify-between px-4 py-2.5",
            "rounded-2xl border flex-shrink-0 transition-all",
            "active:scale-[0.98] touch-manipulation w-full",
            isBroken
              ? "bg-red-500/10 border-red-500/25"
              : atRisk
              ? "bg-amber-500/10 border-amber-500/25"
              : streak > 0
              ? "bg-muted/40 border-border/40"
              : "bg-muted/20 border-border/20"
          )}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={cn(
                "text-2xl flex-shrink-0 transition-all",
                streak >= 7 && !isBroken && "[filter:drop-shadow(0_0_8px_rgba(249,115,22,0.8))]"
              )}
            >
              {isBroken ? "💔" : streak >= 365 ? "👑" : streak >= 100 ? "🏆" : streak >= 30 ? "🥇" : streak >= 7 ? "🔥" : streak > 0 ? "🔥" : "🌱"}
            </span>

            <div className="text-left min-w-0">
              <p className="text-sm font-bold text-foreground leading-tight truncate">
                {isBroken
                  ? "Streak at risk — tap to recover"
                  : streak === 0
                  ? "Start your streak today"
                  : `${streak}-day streak`}
              </p>
              <p className="text-[11px] text-muted-foreground leading-tight mt-0.5 truncate">
                {isBroken
                  ? `${Math.floor(recoverySecondsLeft / 3600)}h to recover`
                  : streak === 0
                  ? "Earn daily to build your streak"
                  : `${365 - streak} days to redemption`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {isMining && (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20">
                <span className="relative flex w-1.5 h-1.5">
                  <span className="absolute inset-0 rounded-full bg-primary animate-ping opacity-75" />
                  <span className="relative rounded-full w-1.5 h-1.5 bg-primary" />
                </span>
                <span className="text-[10px] font-semibold text-primary">Active</span>
              </div>
            )}
            {boostMultiplier > 1 && (
              <span className="text-[10px] font-bold text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full">
                ⚡{boostMultiplier}x
              </span>
            )}
            {(isBroken || atRisk) && (
              <span className="text-[10px] font-semibold text-amber-500">
                Tap →
              </span>
            )}
          </div>
        </button>

        {/* Earth Mining Button */}
        <div className="flex flex-col items-center justify-center py-2">
          <MiningEarthSection
            isMining={isMining}
            isLoading={isLoading}
            isSessionPaused={isSessionPaused}
            sessionNumber={sessionNumber}
            onTap={handleMiningToggle}
          />
        </div>

        {/* QUICK STATS ROW — wrapped in cohesive card */}
        <div className="card-premium p-3 flex-shrink-0">
          <div className="grid grid-cols-3 gap-2">
            <div className="text-center">
              <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">
                Today
              </p>
              <p className={cn(
                "font-mono text-[15px] font-bold tabular-nums text-primary",
                isMining && "animate-pulse"
              )}>
                {todayEarnings.toFixed(4)}
              </p>
            </div>

            <StreakStatsCell
              isMining={isMining}
              streak={streak}
              isBroken={isBroken}
              atRisk={atRisk}
              onOpenRecovery={() => setShowRecovery(true)}
            />
            <div className="text-center">
              <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">
                Session
              </p>
              <p className="font-mono text-[15px] font-bold text-foreground tabular-nums">
                {sessionNumber}/2
              </p>
            </div>
          </div>
        </div>

        {/* GREEN ACTIONS — Step counter */}
        <GreenActionsCard onAwarded={() => fetchRealBalance()} />

        {/* GREEN JOURNEY — Public transport tracker */}
        <GreenJourneyCard onAwarded={() => fetchRealBalance()} />

        {/* TREE PLANTING — Plant a Tree green action */}
        <TreePlantingCard onAwarded={() => fetchRealBalance()} />

        {/* ACTION BUTTONS — pill-shaped with labels */}
        <div className="flex items-center gap-2 w-full flex-shrink-0">
          <div className="relative flex-1">
            {boostMultiplier > 1 && (
              <div className="absolute inset-0 rounded-2xl border-2 border-primary/40 animate-ping opacity-30 pointer-events-none" />
            )}
            <button
              onClick={() => setShowSpeedModal(true)}
              className={cn(
                "relative w-full flex items-center justify-center gap-1.5 h-11 rounded-2xl border touch-manipulation active:scale-[0.97] transition-all text-xs font-semibold",
                boostMultiplier > 1
                  ? "bg-primary/15 border-primary/30 text-primary"
                  : "bg-muted/50 border-border/50 text-foreground"
              )}
            >
              <Zap className="w-4 h-4" /> Boost
              {boostMultiplier > 1 && (
                <span className="ml-0.5 text-[10px] font-bold tabular-nums">{boostMultiplier}x</span>
              )}
            </button>
          </div>
          <button
            onClick={() => setShowInviteModal(true)}
            className="flex-1 flex items-center justify-center gap-1.5 h-11 rounded-2xl bg-muted/50 border border-border/50 text-foreground touch-manipulation active:scale-[0.97] transition-all text-xs font-semibold"
          >
            <Users className="w-4 h-4" /> Invite
          </button>
          <button
            onClick={() => setShowMiningStats(true)}
            className="flex-1 flex items-center justify-center gap-1.5 h-11 rounded-2xl bg-muted/50 border border-border/50 text-foreground touch-manipulation active:scale-[0.97] transition-all text-xs font-semibold"
          >
            <BarChart3 className="w-4 h-4" /> Stats
          </button>
        </div>

        {/*
          Bug 3 fix: floating cards (Green Journey, Plant a Tree, action bar)
          must never sit behind the fixed BottomNav. The container already
          reserves `--page-bottom-space` (nav + banner + safe-area + 28px);
          this trailing spacer adds another safe-area-aware buffer so iOS
          devices with a home-indicator can scroll past the nav cleanly.
        */}
        <div
          aria-hidden="true"
          className="shrink-0"
          style={{ height: 'calc(2rem + env(safe-area-inset-bottom, 0px))' }}
        />
      </div>

      {/* Modals — lazy-mounted only when first opened */}
      <Suspense fallback={null}>
        {showInviteModal && (
          <ReferralModal open={showInviteModal} onOpenChange={setShowInviteModal} />
        )}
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
        {showMiningStats && (
          <MiningStatsModal
            open={showMiningStats}
            onClose={() => setShowMiningStats(false)}
            onUpgrade={() => { setShowMiningStats(false); setShowSpeedModal(true); }}
          />
        )}
        {showRecovery && (
          <StreakRecoveryModal
            open={showRecovery}
            onOpenChange={setShowRecovery}
            streakDays={streak}
            recoverySecondsLeft={recoverySecondsLeft}
            freezesAvailable={freezesAvailable}
            ecoinBalance={typeof realBalance === 'number' ? realBalance : 0}
            onRecovered={() => {
              fetchStreak();
              fetchRealBalance();
            }}
          />
        )}
      </Suspense>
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
    </>

  );
});
MiningEarthSection.displayName = 'MiningEarthSection';

// Stats cell that subscribes to MiningTimerContext for live "Ends in HH:MM"
interface StreakStatsCellProps {
  isMining: boolean;
  streak: number;
  isBroken: boolean;
  atRisk: boolean;
  onOpenRecovery: () => void;
}
const StreakStatsCell = memo(({ isMining, streak, isBroken, atRisk, onOpenRecovery }: StreakStatsCellProps) => {
  const { timeRemaining } = useMiningTimer();
  const [pulseAttention, setPulseAttention] = useState(false);

  useEffect(() => {
    if (atRisk) {
      setPulseAttention(true);
      const t = setTimeout(() => setPulseAttention(false), 3000);
      return () => clearTimeout(t);
    }
  }, [atRisk]);

  const formatEndsIn = (ms: number) => {
    const total = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(total / 3600).toString().padStart(2, '0');
    const m = Math.floor((total % 3600) / 60).toString().padStart(2, '0');
    return `${h}:${m}`;
  };

  const tappable = isBroken || atRisk;

  return (
    <button
      type="button"
      onClick={() => tappable && onOpenRecovery()}
      disabled={!tappable}
      className={cn(
        "text-center border-x border-border/50 transition-all rounded-lg",
        isBroken && "bg-amber-500/10",
        pulseAttention && "animate-pulse bg-amber-500/10"
      )}
    >
      <p className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">
        {isBroken ? '⚠️ Streak' : isMining ? 'Ends In' : 'Streak'}
      </p>
      <p
        className={cn(
          "font-mono text-[15px] font-bold tabular-nums",
          isBroken ? "text-destructive" : "text-foreground"
        )}
      >
        {isMining
          ? formatEndsIn(timeRemaining)
          : streak > 0
          ? `🔥 ${streak}d`
          : '—'}
      </p>
    </button>
  );
});
StreakStatsCell.displayName = 'StreakStatsCell';

export { PiHeaderContent as PiHeader };
