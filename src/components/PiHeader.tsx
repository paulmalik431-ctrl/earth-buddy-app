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
import { StreakCardSimple } from "./mining/StreakCardSimple";
import { useStreakSimple } from "@/hooks/useStreakSimple";

import { BalanceCard } from "./home/BalanceCard";
import { QuickActionsRow } from "./home/QuickActionsRow";
import { FeaturedProjectCard } from "./home/FeaturedProjectCard";
import { SupportButton } from "./home/SupportButton";
import { ImpactStatsRow } from "./home/ImpactStatsRow";

import { Shield, Zap } from "lucide-react";
import { Button } from "./ui/button";
import { BoostCountdown } from "./BoostCountdown";
import { useNavigate } from "react-router-dom";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { getCache, setCache, CACHE_KEYS } from "@/lib/cache";
import { markStartup, startTiming, endTiming, reportStartup } from "@/lib/startupProfiler";

// Lazy load heavy modals and ads - they're rarely used on initial load
const ReferralModal = lazy(() => import("./ReferralModal").then(m => ({ default: m.ReferralModal })));
const SpeedTierModal = lazy(() => import("./SpeedTierModal").then(m => ({ default: m.SpeedTierModal })));
const MiningStatsModal = lazy(() => import("./MiningStatsModal").then(m => ({ default: m.MiningStatsModal })));
const BannerAdSlot = lazy(() => import("./ads/BannerAdSlot").then(m => ({ default: m.BannerAdSlot })));

// DEFER adManager import - don't load on initial bundle
let adManager: typeof import('@/services/adManager').adManager | null = null;
const getAdManager = async () => {
  if (!adManager) {
    const module = await import('@/services/adManager');
    adManager = module.adManager;
  }
  return adManager;
};

const PiHeaderContent = memo(() => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { isAdmin } = useAdminCheck();
  
  // Cache-first data loading with useMemo for initial value
  const cachedBalance = useMemo(() => getCache<number>(CACHE_KEYS.DASHBOARD_BALANCE), []);
  const [realBalance, setRealBalance] = useState<number | null>(cachedBalance);
  const [isBalanceLoading, setIsBalanceLoading] = useState(!cachedBalance);
  const [userName, setUserName] = useState<string>('');
  
  // Use the SIMPLE streak hook - no caching, always server truth
  const { streak, isLoading: isStreakLoading, checkin } = useStreakSimple();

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

  // OneSignal is now deferred in main.tsx - removed from here to speed up first paint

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
    markStartup('home_rendered');
    isMountedRef.current = true;
    
    // Report startup timing after a short delay
    const reportTimer = setTimeout(() => {
      markStartup('interactive');
      reportStartup();
    }, 1000);
    
    return () => {
      isMountedRef.current = false;
      clearTimeout(reportTimer);
    };
  }, []);

  // Deferred data fetching - non-blocking
  useEffect(() => {
    markStartup('balance_fetch_start');
    fetchRealBalance().then(() => markStartup('balance_fetch_done'));
    fetchUserProfile();

    // DEFER realtime subscription - not needed for first paint
    let channel: ReturnType<typeof supabase.channel> | null = null;
    const realtimeTimer = setTimeout(() => {
      markStartup('realtime_subscribe_start');
      channel = supabase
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
      markStartup('realtime_subscribe_done');
    }, 2000);

    // DEFER banner ad - not critical for initial render
    const adTimer = setTimeout(async () => {
      markStartup('ads_init_start');
      const mgr = await getAdManager();
      mgr.initBannerDeferred(500);
      markStartup('ads_init_done');
    }, 3000);

    return () => {
      clearTimeout(realtimeTimer);
      clearTimeout(adTimer);
      if (channel) {
        supabase.removeChannel(channel);
      }
      getAdManager().then(mgr => mgr.hideBanner()).catch(() => {});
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
      const mgr = await getAdManager();
      await mgr.showAdForContext('mining_start');
      
      // Start mining after ad (or timeout)
      await startMining();
      
      // Call streak checkin after mining starts
      await checkin().catch(e => console.log('[PiHeader] Streak checkin failed:', e));
      
      mgr.resetAdSession();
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

      const mgr = await getAdManager();
      const result = await mgr.showAdForContext('boost_activation');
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

  // handleTakeAction removed - now handled by SupportButton component

  const numericBalance = typeof realBalance === 'number' ? realBalance : 0;
  const displayBalance = numericBalance + (isMining ? liveEarnings : 0);
  const progress = getProgress();
  const sessionExpired = isMining && timeRemaining <= 0;

  return (
    <div className="bg-background pb-20">
      {/* Main Content - Tight spacing */}
      <div className="container-app py-3 space-y-3 safe-top">
        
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

        {/* Welcome text - only show if name exists */}
        {userName && (
          <p className="text-sm text-muted-foreground -mt-1">
            Welcome back, <span className="text-foreground font-medium">{userName.split(' ')[0]}</span>
          </p>
        )}

        {/* Balance Card */}
        <BalanceCard
          balance={displayBalance}
          isLoading={isBalanceLoading}
          onWalletClick={() => navigate('/wallet')}
        />

        {/* Boost indicator - compact */}
        {boostMultiplier > 1 && (
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-primary/5 border border-primary/15">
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
          onTakeAction={() => navigate('/projects')}
          onInvite={() => setShowInviteModal(true)}
        />

        {/* Streak Card */}
        <StreakCardSimple
          streak={streak}
          isLoading={isStreakLoading}
        />

        {/* Support Climate Action */}
        <SupportButton />

        {/* Environmental Impact Stats */}
        <ImpactStatsRow />

        {/* Featured Project */}
        <FeaturedProjectCard
          onClick={() => navigate('/projects')}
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
    </div>
  );
});

PiHeaderContent.displayName = 'PiHeaderContent';

export { PiHeaderContent as PiHeader };
