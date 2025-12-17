import { useEffect, useState, useCallback } from "react";
import ecoLogo from "@/assets/eco-logo.png";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "./ui/button";
import { useToast } from "@/hooks/use-toast";
import { useMining } from "@/contexts/MiningContext";
import { RewardAnimation } from "./RewardAnimation";
import { ReferralSuccessAnimation } from "./ReferralSuccessAnimation";
import { ReferralModal } from "./ReferralModal";
import { SpeedTierModal } from "./SpeedTierModal";
import { MiningStatsModal } from "./MiningStatsModal";
import { ThemeToggle } from "./ThemeToggle";
import { BottomNav } from "./BottomNav";

import { MiningHero } from "./mining/MiningHero";
import { StreakAchievementCard } from "./mining/StreakAchievementCard";

import { Shield, Zap } from "lucide-react";
import { BoostCountdown } from "./BoostCountdown";
import { useNavigate } from "react-router-dom";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { admobService } from "@/services/admobService";
import { adFrequencyManager } from "@/services/adFrequencyManager";
import { useOneSignal } from "@/hooks/useOneSignal";
import { getCache, setCache, CACHE_KEYS } from "@/lib/cache";
import { Skeleton } from "./ui/skeleton";
import { BannerAdSlot } from "./ads/BannerAdSlot";

const PiHeaderContent = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { isAdmin } = useAdminCheck();
  
  // Cache-first data loading
  const cachedBalance = getCache<number>(CACHE_KEYS.DASHBOARD_BALANCE);
  const [realBalance, setRealBalance] = useState<number | null>(cachedBalance);
  const [isBalanceLoading, setIsBalanceLoading] = useState(!cachedBalance);
  const [userName, setUserName] = useState<string>('');
  
  const [streakData, setStreakData] = useState({
    currentStreakDays: 0,
    streakStatus: "full" as "full" | "half_dead" | "dead",
  });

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

  // Fetch streak data
  const fetchStreak = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      
      const { data } = await supabase
        .from('user_streaks')
        .select('current_streak_days, streak_status')
        .eq('user_id', user.id)
        .maybeSingle();
        
      if (data) {
        setStreakData({
          currentStreakDays: data.current_streak_days || 0,
          streakStatus: (data.streak_status as "full" | "half_dead" | "dead") || "full",
        });
      }
    } catch (error) {
      console.error('Error fetching streak:', error);
    }
  }, []);

  useEffect(() => {
    fetchRealBalance();
    fetchUserProfile();
    fetchStreak();

    // Enable banner ad
    admobService.showBannerAd();

    // Set up real-time subscription for balance updates
    const channel = supabase
      .channel('balance-changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'eco_balances'
      }, () => {
        fetchRealBalance();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      admobService.hideBannerAd();
    };
  }, [fetchRealBalance, fetchUserProfile, fetchStreak]);

  const handleMiningToggle = async () => {
    if (isMining) {
      setShowMiningStats(true);
    } else {
      // Start session immediately - don't block with ad
      await startMining();
      adFrequencyManager.resetSession();
      
      // Show interstitial AFTER session starts (sometimes)
      setTimeout(async () => {
        if (adFrequencyManager.canShowSessionInterstitial()) {
          // Random chance (30%) to show interstitial after start
          if (Math.random() < 0.3) {
            await admobService.showInterstitialAd();
            adFrequencyManager.recordSessionInterstitialShown();
          }
        }
      }, 1500);
    }
  };

  const handleBoostClick = async () => {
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

      const result = await admobService.showRewardedAd();
      if (result) {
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
    }
  };

  const numericBalance = typeof realBalance === 'number' ? realBalance : 0;
  const displayBalance = numericBalance + (isMining ? liveEarnings : 0);
  const progress = getProgress();
  const sessionExpired = isMining && timeRemaining <= 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/20 pb-24">
      {/* Main Content */}
      <div className="container-app py-4 space-y-6 safe-top">
        
        {/* Header Bar */}
        <header className="bg-card rounded-xl p-4 shadow-card border border-border/50">
          <div className="flex items-center justify-between gap-3">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <img 
                src={ecoLogo} 
                alt="Eco" 
                className="w-8 h-8 object-contain"
              />
              <span className="text-sm font-bold text-primary">ECO</span>
            </div>
            
            {/* Balance */}
            <div className="text-center flex-1">
              {isBalanceLoading ? (
                <Skeleton className="h-7 w-24 mx-auto" />
              ) : (
                <>
                  <div className="font-mono text-xl font-bold text-foreground">
                    {displayBalance.toFixed(4)}
                  </div>
                  <div className="text-2xs text-muted-foreground uppercase tracking-wider">
                    ECO Balance
                  </div>
                </>
              )}
            </div>
            
            {/* Actions */}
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
          </div>
        </header>

        {/* Welcome */}
        {userName && (
          <div className="text-center">
            <h1 className="text-xl font-semibold">
              Welcome back, {userName.split(' ')[0]}
            </h1>
          </div>
        )}

        {/* Speed Tier */}
        {boostMultiplier > 1 && (
          <div className="bg-primary/5 rounded-lg px-3 py-2 border border-primary/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium text-primary">
                  {boostMultiplier}x Boosted
                </span>
              </div>
              <BoostCountdown boostMultiplier={boostMultiplier} />
            </div>
          </div>
        )}

        {/* Mining Hero */}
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

        {/* Streak Card */}
        <StreakAchievementCard
          currentStreak={streakData.currentStreakDays}
          status={streakData.streakStatus}
          onTap={() => navigate('/settings')}
        />
      </div>

      {/* Banner Ad Slot */}
      <BannerAdSlot className="px-4" />

      {/* Bottom Navigation */}
      <BottomNav />

      {/* Modals */}
      <ReferralModal 
        open={showInviteModal} 
        onOpenChange={setShowInviteModal} 
      />

      <SpeedTierModal 
        open={showSpeedModal} 
        onOpenChange={setShowSpeedModal} 
        currentRate={miningRate} 
      />

      <MiningStatsModal 
        open={showMiningStats} 
        onClose={() => setShowMiningStats(false)} 
        onUpgrade={() => {
          setShowMiningStats(false);
          setShowSpeedModal(true);
        }} 
      />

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
};

export { PiHeaderContent as PiHeader };
