import { useEffect, useState, useCallback, memo, useMemo, lazy, Suspense, useRef } from "react";
import ecoLogo from "@/assets/eco-logo.png";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useMining } from "@/contexts/MiningContext";
import { RewardAnimation } from "./RewardAnimation";
import { ReferralSuccessAnimation } from "./ReferralSuccessAnimation";
import { ThemeToggle } from "./ThemeToggle";
import { BottomNav } from "./BottomNav";

import { MiningHero } from "./mining/MiningHero";
import { StreakCardV2 } from "./mining/StreakCardV2";
import { useStreakV2 } from "@/hooks/useStreakV2";

import { BalanceCard } from "./home/BalanceCard";
import { QuickActionsRow } from "./home/QuickActionsRow";
import { FeaturedProjectCard } from "./home/FeaturedProjectCard";

import { Shield, Zap } from "lucide-react";
import { Button } from "./ui/button";
import { BoostCountdown } from "./BoostCountdown";
import { useNavigate } from "react-router-dom";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { adManager } from "@/services/adManager";
import { useOneSignal } from "@/hooks/useOneSignal";
import { getCache, setCache, CACHE_KEYS } from "@/lib/cache";
import { Skeleton } from "./ui/skeleton";
import { markPerf } from "@/lib/perfLogger";

// Lazy load heavy modals - they're rarely used on initial load
const ReferralModal = lazy(() => import("./ReferralModal").then(m => ({ default: m.ReferralModal })));
const SpeedTierModal = lazy(() => import("./SpeedTierModal").then(m => ({ default: m.SpeedTierModal })));
const MiningStatsModal = lazy(() => import("./MiningStatsModal").then(m => ({ default: m.MiningStatsModal })));
const MilestoneCelebration = lazy(() => import("./mining/MilestoneCelebration").then(m => ({ default: m.MilestoneCelebration })));
const BannerAdSlot = lazy(() => import("./ads/BannerAdSlot").then(m => ({ default: m.BannerAdSlot })));

const PiHeaderContent = memo(() => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { isAdmin } = useAdminCheck();
  
  // Cache-first data loading with useMemo for initial value
  const cachedBalance = useMemo(() => getCache<number>(CACHE_KEYS.DASHBOARD_BALANCE), []);
  const [realBalance, setRealBalance] = useState<number | null>(cachedBalance);
  const [isBalanceLoading, setIsBalanceLoading] = useState(!cachedBalance);
  const [userName, setUserName] = useState<string>('');
  
  // Use the streak hook
  const { streak, streakData, graceFormatted, isLoading: isStreakLoading, recover, earnFreeze, milestoneReached, clearMilestone, checkin } = useStreakV2();

  // Animation states
  const [showRewardAnimation, setShowRewardAnimation] = useState(false);
  const [rewardAmount, setRewardAmount] = useState(0);
  const [showReferralSuccess, setShowReferralSuccess] = useState(false);

  // Use the mining context
  const {
    isMining,
    isLoading,
    timeRemaining,
    liveEarnings,
    miningRate,
    boostMultiplier,
    getProgress,
    startMining,
  } = useMining();

  // Register for OneSignal push notifications
  useOneSignal();

  // Modal states
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showSpeedModal, setShowSpeedModal] = useState(false);
  const [showMiningStats, setShowMiningStats] = useState(false);

  // Fetch real balance from Supabase
  const fetchRealBalance = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setIsBalanceLoading(false);
        return;
      }
      
      const { data, error } = await supabase
        .from('eco_balances')
        .select('balance_points')
        .eq('user_id', user.id)
        .maybeSingle();
        
      if (error) {
        console.error('Error fetching balance:', error);
        setIsBalanceLoading(false);
        return;
      }
      
      const balance = Number(data?.balance_points) || 0;
      setRealBalance(balance);
      setCache(CACHE_KEYS.DASHBOARD_BALANCE, balance);
    } catch (error) {
      console.error('Error in fetchRealBalance:', error);
    } finally {
      setIsBalanceLoading(false);
    }
  }, []);

  // Fetch user profile data
  const fetchUserProfile = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      
      const { data } = await supabase
        .from('profiles')
        .select('full_name, first_name, last_name')
        .eq('id', user.id)
        .maybeSingle();
        
      if (data) {
        const name = data.full_name || 
          `${data.first_name || ''} ${data.last_name || ''}`.trim() || 
          'User';
        setUserName(name);
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  }, []);

  // Track if component is mounted for cleanup
  const isMountedRef = useRef(true);

  // Mark first render for perf logging
  useEffect(() => {
    markPerf('first_render');
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Deferred data fetching and ad initialization
  useEffect(() => {
    // Fetch data immediately (but non-blocking)
    fetchRealBalance();
    fetchUserProfile();

    // Set up real-time subscription for balance updates (single instance)
    const channel = supabase
      .channel('balance-changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'eco_balances'
      }, () => {
        if (isMountedRef.current) {
          fetchRealBalance();
        }
      })
      .subscribe();

    // DEFER banner ad - not critical for initial render
    adManager.initBannerDeferred(3000);

    return () => {
      supabase.removeChannel(channel);
      adManager.hideBanner();
    };
  }, [fetchRealBalance, fetchUserProfile]);

  // Prevent double-tap during async operations
  const isActionInProgressRef = useRef(false);

  const handleMiningToggle = async () => {
    if (isMining) {
      setShowMiningStats(true);
      return;
    }
    
    // Prevent double-tap
    if (isActionInProgressRef.current) return;
    isActionInProgressRef.current = true;
    
    try {
      // Show interstitial BEFORE mining starts (non-blocking with timeout)
      await adManager.showAdForContext('mining_start');
      
      // Start mining after ad (or timeout)
      await startMining();
      
      // Call streak checkin after mining starts
      await checkin().catch(e => console.log('[PiHeader] Streak checkin failed:', e));
      
      adManager.resetAdSession();
    } finally {
      isActionInProgressRef.current = false;
    }
  };

  const handleBoostClick = async () => {
    // Prevent double-tap
    if (isActionInProgressRef.current) return;
    isActionInProgressRef.current = true;
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to watch ads and earn boosts.",
          variant: "destructive",
        });
        return;
      }

      const result = await adManager.showAdForContext('boost_activation');
      if (result.shown || result.skipped) {
        const boostDurationMs = 30 * 60 * 1000; // 30 minutes
        const now = new Date();
        const expiresAt = new Date(now.getTime() + boostDurationMs);

        await supabase.from('boosts').insert({
          user_id: user.id,
          type: 'ad_reward',
          value: 1.5,
          expires_at: expiresAt.toISOString(),
        });

        toast({
          title: "1.5x Boost Activated!",
          description: "Your rate is boosted for 30 minutes.",
        });
      }
    } catch (error) {
      console.error('Error with boost:', error);
      toast({
        title: "Boost unavailable",
        description: "Please try again later.",
        variant: "destructive",
      });
    } finally {
      isActionInProgressRef.current = false;
    }
  };

  const handleTakeAction = async () => {
    // Prevent double-tap
    if (isActionInProgressRef.current) return;
    isActionInProgressRef.current = true;
    
    try {
      // Show interstitial with timeout (never blocks navigation)
      await adManager.showAdForContext('project_action');
      navigate('/projects');
    } finally {
      isActionInProgressRef.current = false;
    }
  };

  const numericBalance = typeof realBalance === 'number' ? realBalance : 0;
  const displayBalance = numericBalance + (isMining ? liveEarnings : 0);
  const progress = getProgress();
  const sessionExpired = isMining && timeRemaining <= 0;

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Main Content */}
      <div className="container-app py-4 space-y-5 safe-top">
        
        {/* Header Bar - Minimal */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img 
              src={ecoLogo} 
              alt="ECOIN" 
              className="w-7 h-7 object-contain"
            />
            <span className="text-sm font-bold text-primary">ECOIN</span>
          </div>
          
          <div className="flex items-center gap-1">
            {isAdmin && (
              <Button 
                variant="ghost" 
                size="icon-sm"
                onClick={() => navigate('/admin')} 
                title="Admin"
              >
                <Shield className="w-4 h-4 text-primary" />
              </Button>
            )}
            <ThemeToggle />
          </div>
        </header>

        {/* Welcome text */}
        {userName && (
          <p className="text-sm text-muted-foreground">
            Welcome back, <span className="text-foreground font-medium">{userName.split(' ')[0]}</span>
          </p>
        )}

        {/* Balance Card */}
        <BalanceCard
          balance={displayBalance}
          isLoading={isBalanceLoading}
          onWalletClick={() => navigate('/wallet')}
        />

        {/* Boost indicator */}
        {boostMultiplier > 1 && (
          <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-primary/5 border border-primary/15">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">
                {boostMultiplier}x Boost Active
              </span>
            </div>
            <BoostCountdown boostMultiplier={boostMultiplier} />
          </div>
        )}

        {/* Mining Hero - Tappable ring */}
        <MiningHero
          isActive={isMining}
          isPaused={sessionExpired}
          isLoading={isLoading}
          progress={progress}
          timeRemaining={timeRemaining}
          rate={miningRate}
          earned={liveEarnings}
          boostMultiplier={boostMultiplier}
          onStart={handleMiningToggle}
          onBoost={handleBoostClick}
        />

        {/* Quick Actions */}
        <QuickActionsRow
          onBoost={handleBoostClick}
          onTakeAction={handleTakeAction}
          onInvite={() => setShowInviteModal(true)}
        />

        {/* Streak Card */}
        <StreakCardV2
          streakData={streakData}
          graceFormatted={graceFormatted}
          streakBeforeBreak={streak.streakBeforeBreak}
          onRecover={recover}
          onEarnFreeze={earnFreeze}
          isLoading={isStreakLoading}
        />

        {/* Featured Project */}
        <FeaturedProjectCard
          onClick={handleTakeAction}
        />
      </div>

      {/* Banner Ad Slot - Lazy loaded */}
      <Suspense fallback={<div className="h-12 px-4" />}>
        <BannerAdSlot className="px-4" />
      </Suspense>

      {/* Bottom Navigation */}
      <BottomNav />

      {/* Modals - Lazy loaded */}
      <Suspense fallback={null}>
        {showInviteModal && (
          <ReferralModal 
            open={showInviteModal} 
            onOpenChange={setShowInviteModal} 
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {showSpeedModal && (
          <SpeedTierModal 
            open={showSpeedModal} 
            onOpenChange={setShowSpeedModal} 
            currentRate={miningRate} 
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {showMiningStats && (
          <MiningStatsModal 
            open={showMiningStats} 
            onClose={() => setShowMiningStats(false)} 
            onUpgrade={() => {
              setShowMiningStats(false);
              setShowSpeedModal(true);
            }} 
          />
        )}
      </Suspense>

      {/* Animations */}
      <RewardAnimation 
        show={showRewardAnimation} 
        amount={rewardAmount} 
        onComplete={() => {
          setShowRewardAnimation(false);
          fetchRealBalance();
        }} 
      />

      <ReferralSuccessAnimation 
        show={showReferralSuccess} 
        onComplete={() => setShowReferralSuccess(false)} 
      />

      {/* Milestone Celebration - Lazy loaded */}
      <Suspense fallback={null}>
        {milestoneReached !== null && (
          <MilestoneCelebration
            show={milestoneReached !== null}
            milestone={milestoneReached || 0}
            onComplete={clearMilestone}
          />
        )}
      </Suspense>
    </div>
  );
});

PiHeaderContent.displayName = 'PiHeaderContent';

export { PiHeaderContent as PiHeader };
