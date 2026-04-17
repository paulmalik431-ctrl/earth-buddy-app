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
import { StreakCardSimple } from "./mining/StreakCardSimple";
import { useStreakSimple } from "@/hooks/useStreakSimple";
import { BalanceCard } from "./home/BalanceCard";
import { MotivationalBanner } from "./home/MotivationalBanner";
import { Shield, Crown, Users } from "lucide-react";
import { Button } from "./ui/button";
import { BoostCountdown } from "./BoostCountdown";
import { useNavigate } from "react-router-dom";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { getCache, setCache, CACHE_KEYS } from "@/lib/cache";
import { useAuthSession } from "@/hooks/useAuthSession";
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
  const { userId, isAuthenticated } = useAuthSession();

  const cachedBalance = useMemo(() => getCache<number>(CACHE_KEYS.DASHBOARD_BALANCE), []);
  const [realBalance, setRealBalance] = useState<number | null>(cachedBalance);
  const [isBalanceLoading, setIsBalanceLoading] = useState(!cachedBalance);
  const [userName, setUserName] = useState('');
  const { streak, isLoading: isStreakLoading, checkin } = useStreakSimple();

  const [showRewardAnimation, setShowRewardAnimation] = useState(false);
  const [rewardAmount, setRewardAmount] = useState(0);
  const [showReferralSuccess, setShowReferralSuccess] = useState(false);

  const {
    isMining, isLoading, miningRate, boostMultiplier,
    sessionNumber, isSessionPaused, startMining,
  } = useMiningState();

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showSpeedModal, setShowSpeedModal] = useState(false);
  const [showMiningStats, setShowMiningStats] = useState(false);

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
  const sessionExpired = false;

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
          onWalletClick={() => navigate('/buy-ecoin')}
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

        {/* Earth Mining Button + Timer (timer-bound, isolated re-renders) */}
        <MiningEarthSection
          isMining={isMining}
          isLoading={isLoading}
          isSessionPaused={isSessionPaused}
          sessionNumber={sessionNumber}
          onTap={handleMiningToggle}
        />

        {isSessionPaused && (
          <p className="text-center text-xs text-warning font-semibold">
            Session 1 complete — tap the Earth to start Session 2
          </p>
        )}

        {/* Quick Actions: Boost & Invite */}
        <div className="grid grid-cols-2 gap-3">
          <Button
            onClick={() => navigate('/boost')}
            variant={isBoostActive ? "outline" : "default"}
            className={`h-12 gap-2 ${isBoostActive ? 'border-yellow-500/30 bg-yellow-500/5' : 'bg-gradient-to-r from-yellow-500 to-primary text-white'}`}
          >
            <Crown className="w-4 h-4" />
            {isBoostActive ? 'Boost Active' : 'Boost'}
          </Button>
          <Button
            onClick={() => setShowInviteModal(true)}
            variant="outline"
            className="h-12 gap-2"
          >
            <Users className="w-4 h-4" />
            Invite Friends
          </Button>
        </div>

        {/* Streak */}
        <StreakCardSimple streak={streak} isLoading={isStreakLoading} />

        {/* Banner Ad */}
        <Suspense fallback={null}>
          <BannerAdSlot className="rounded-2xl overflow-hidden" />
        </Suspense>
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
