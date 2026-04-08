import { useEffect, useState, useCallback, memo, useMemo, lazy, Suspense, useRef } from "react";
import ecoLogo from "@/assets/eco-logo.png";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useMining } from "@/contexts/MiningContext";
import { RewardAnimation } from "./RewardAnimation";
import { ReferralSuccessAnimation } from "./ReferralSuccessAnimation";
import { ThemeToggle } from "./ThemeToggle";
import { EarthMiningButton } from "./mining/EarthMiningButton";
import { SessionTimer } from "./mining/SessionTimer";
import { StreakCardSimple } from "./mining/StreakCardSimple";
import { useStreakSimple } from "@/hooks/useStreakSimple";
import { BalanceCard } from "./home/BalanceCard";
import { QuickActionsRow } from "./home/QuickActionsRow";
import { DailyProgress } from "./home/DailyProgress";
import { MotivationalBanner } from "./home/MotivationalBanner";
import { CommunityProof } from "./home/CommunityProof";
import { Shield, Leaf, Crown, Heart } from "lucide-react";
import { Button } from "./ui/button";
import { BoostCountdown } from "./BoostCountdown";
import { useNavigate } from "react-router-dom";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { getCache, setCache, CACHE_KEYS } from "@/lib/cache";
import { useAuthSession } from "@/hooks/useAuthSession";
import { useDailySupport } from "@/hooks/useDailySupport";
import { useBoostSubscription } from "@/hooks/useBoostSubscription";

const ReferralModal = lazy(() => import("./ReferralModal").then(m => ({ default: m.ReferralModal })));
const SpeedTierModal = lazy(() => import("./SpeedTierModal").then(m => ({ default: m.SpeedTierModal })));
const MiningStatsModal = lazy(() => import("./MiningStatsModal").then(m => ({ default: m.MiningStatsModal })));
const BannerAdSlot = lazy(() => import("./ads/BannerAdSlot").then(m => ({ default: m.BannerAdSlot })));

let adManager: typeof import('@/services/adManager').adManager | null = null;
const getAdManager = async () => {
  if (!adManager) { const m = await import('@/services/adManager'); adManager = m.adManager; }
  return adManager;
};

const PiHeaderContent = memo(() => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { isAdmin } = useAdminCheck();
  const { user, userId, isAuthenticated } = useAuthSession();

  const cachedBalance = useMemo(() => getCache<number>(CACHE_KEYS.DASHBOARD_BALANCE), []);
  const [realBalance, setRealBalance] = useState<number | null>(cachedBalance);
  const [isBalanceLoading, setIsBalanceLoading] = useState(!cachedBalance);
  const [userName, setUserName] = useState('');
  const { streak, isLoading: isStreakLoading, checkin } = useStreakSimple();

  const [showRewardAnimation, setShowRewardAnimation] = useState(false);
  const [rewardAmount, setRewardAmount] = useState(0);
  const [showReferralSuccess, setShowReferralSuccess] = useState(false);

  const {
    isMining, isLoading, timeRemaining, liveEarnings,
    miningRate, boostMultiplier, sessionNumber, isSessionPaused,
    getProgress, startMining,
  } = useMining();

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showSpeedModal, setShowSpeedModal] = useState(false);
  const [showMiningStats, setShowMiningStats] = useState(false);

  // Daily support status for progress tracking
  const { hasSupportedToday, support: doSupport, isCheckinLoading: isSupportLoading } = useDailySupport();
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
    try {
      // Skip interstitial ads for Boost subscribers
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

  const handleBoostClick = () => {
    navigate('/boost');
  };

  const handleSupportClick = async () => {
    if (isActionInProgressRef.current || hasSupportedToday || isSupportLoading) return;
    isActionInProgressRef.current = true;
    try {
      // Always trigger interstitial ad on Support
      const mgr = await getAdManager();
      await mgr.showAdForContext('project_action');
      const success = await doSupport();
      if (success) {
        toast({ title: "🌍 Thank you!", description: "Climate action recorded for today." });
      }
    } catch {
      toast({ title: "Support unavailable", variant: "destructive" });
    } finally { isActionInProgressRef.current = false; }
  };

  const numericBalance = typeof realBalance === 'number' ? realBalance : 0;
  const displayBalance = numericBalance + (isMining ? liveEarnings : 0);
  const progress = getProgress();
  const sessionExpired = isMining && timeRemaining <= 0;

  return (
    <div className="bg-background min-h-screen">
      <div className="container-app py-4 space-y-4 safe-top pb-24">

        {/* Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src={ecoLogo} alt="ECOIN" className="w-7 h-7 object-contain" />
            <span className="text-base font-bold text-foreground tracking-tight">ECOIN</span>
            {userName && (
              <span className="text-xs text-muted-foreground font-medium">• {userName.split(' ')[0]}</span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {isAdmin && (
              <Button variant="ghost" size="icon" className="w-8 h-8" onClick={() => navigate('/admin')} title="Admin">
                <Shield className="w-4 h-4 text-primary" />
              </Button>
            )}
            <ThemeToggle />
          </div>
        </header>

        {/* Balance hero */}
        <BalanceCard
          balance={displayBalance}
          isLoading={isBalanceLoading}
          isMining={isMining}
          miningRate={miningRate}
          streak={streak}
          onWalletClick={() => navigate('/wallet')}
        />

        {/* Motivational message */}
        <MotivationalBanner streak={streak} balance={displayBalance} isMining={isMining} />

        {/* Active boost indicator */}
        {boostMultiplier > 1 && (
          <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-primary/8 border border-primary/15">
            <span className="text-xs font-semibold text-primary">⚡ {boostMultiplier}x Boost Active</span>
            <BoostCountdown boostMultiplier={boostMultiplier} />
          </div>
        )}

        {/* Earth Mining Button */}
        <EarthMiningButton
          isActive={isMining}
          isPaused={sessionExpired || isSessionPaused}
          isLoading={isLoading}
          progress={progress}
          earned={liveEarnings}
          sessionNumber={sessionNumber}
          onTap={handleMiningToggle}
        />

        {/* Timer */}
        {isMining && !sessionExpired && !isSessionPaused && (
          <SessionTimer timeRemaining={timeRemaining} isActive={true} className="py-1" />
        )}

        {isSessionPaused && (
          <p className="text-center text-xs text-warning font-semibold">
            Session 1 complete — tap the Earth to start Session 2
          </p>
        )}

        {/* Boost & Support buttons */}
        <div className="grid grid-cols-2 gap-3">
          <Button
            onClick={handleBoostClick}
            variant={isBoostActive ? "outline" : "default"}
            className={`h-12 gap-2 ${isBoostActive ? 'border-yellow-500/30 bg-yellow-500/5' : 'bg-gradient-to-r from-yellow-500 to-primary text-white'}`}
          >
            <Crown className="w-4 h-4" />
            {isBoostActive ? 'Boost Active' : 'Boost'}
          </Button>
          <Button
            onClick={handleSupportClick}
            disabled={hasSupportedToday || isSupportLoading}
            variant="outline"
            className="h-12 gap-2"
          >
            <Heart className={`w-4 h-4 ${hasSupportedToday ? 'text-primary fill-primary' : ''}`} />
            {hasSupportedToday ? 'Supported ✓' : 'Support'}
          </Button>
        </div>

        {/* Daily Progress Tracker */}
        <DailyProgress
          hasMined={isMining || liveEarnings > 0}
          hasTakenAction={hasSupportedToday}
          streakActive={streak > 0}
        />

        {/* Quick Actions */}
        <QuickActionsRow
          onBoost={handleBoostClick}
          onTakeAction={() => navigate('/projects')}
          onInvite={() => setShowInviteModal(true)}
        />

        {/* Streak */}
        <StreakCardSimple streak={streak} isLoading={isStreakLoading} />

        {/* Community proof */}
        <CommunityProof />

        {/* Banner Ad */}
        <Suspense fallback={null}>
          <BannerAdSlot className="rounded-2xl overflow-hidden" />
        </Suspense>

        {/* Impact section */}
        <div className="card-premium p-4">
          <div className="flex items-center gap-2 mb-3">
            <Leaf className="w-5 h-5 text-primary" />
            <span className="text-sm font-semibold text-foreground">Your Climate Impact</span>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="text-lg font-bold text-foreground">{streak}</div>
              <div className="text-[11px] text-muted-foreground">Active Days</div>
            </div>
            <div>
              <div className="text-lg font-bold text-primary">{displayBalance.toFixed(2)}</div>
              <div className="text-[11px] text-muted-foreground">ECOIN Mined</div>
            </div>
            <div>
              <div className="text-lg font-bold text-foreground">{(displayBalance * 0.01).toFixed(1)}kg</div>
              <div className="text-[11px] text-muted-foreground">CO₂ Offset</div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <Suspense fallback={null}>
        {showInviteModal && <ReferralModal open={showInviteModal} onOpenChange={setShowInviteModal} />}
      </Suspense>
      <Suspense fallback={null}>
        {showSpeedModal && <SpeedTierModal open={showSpeedModal} onOpenChange={setShowSpeedModal} currentRate={miningRate} />}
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
      <RewardAnimation show={showRewardAnimation} amount={rewardAmount} onComplete={() => { setShowRewardAnimation(false); fetchRealBalance(); }} />
      <ReferralSuccessAnimation show={showReferralSuccess} onComplete={() => setShowReferralSuccess(false)} />
    </div>
  );
});

PiHeaderContent.displayName = 'PiHeaderContent';
export { PiHeaderContent as PiHeader };
