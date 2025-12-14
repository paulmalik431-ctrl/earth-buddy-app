import { useEffect, useState } from "react";
import ecoLogo from "@/assets/eco-logo.png";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "./ui/button";
import { useToast } from "@/hooks/use-toast";
import { MiningProvider, useMining } from "@/contexts/MiningContext";
import { RewardAnimation } from "./RewardAnimation";
import { ReferralSuccessAnimation } from "./ReferralSuccessAnimation";
import { ReferralModal } from "./ReferralModal";
import { SpeedTierModal } from "./SpeedTierModal";
import { MiningStatsModal } from "./MiningStatsModal";
import { ThemeToggle } from "./ThemeToggle";
import { AmbientParticles } from "./AmbientParticles";
import { FloatingButtons } from "./FloatingButtons";
import { MiningEarthButton } from "./mining/MiningEarthButton";
import { AdBoostButton } from "./AdBoostButton";
import { StreakRestoreButton } from "./StreakRestoreButton";
import { Shield, MessageCircle, Users, Zap, Send, Clock, Settings, Home, Wallet, User, Heart, Film } from "lucide-react";
import { BoostCountdown } from "./BoostCountdown";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { useNavigate } from "react-router-dom";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { admobService } from "@/services/admobService";
const PiHeaderContent = () => {
  const {
    toast
  } = useToast();
  const navigate = useNavigate();
  const {
    isAdmin
  } = useAdminCheck();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [realBalance, setRealBalance] = useState(0);
  const [userName, setUserName] = useState<string>('');
  const [streakData, setStreakData] = useState({
    currentStreakDays: 365,
    streakStatus: "full" as "full" | "half_dead" | "dead",
    lastAdWatchedAt: null as string | null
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
    formatTimeRemaining,
    getProgress,
    startMining,
    stopMining
  } = useMining();

  // Modal states
  const [showChatModal, setShowChatModal] = useState(false);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showSpeedModal, setShowSpeedModal] = useState(false);
  const [showMiningStats, setShowMiningStats] = useState(false);
  
  // Daily ad tracking
  const [remainingAdsToday, setRemainingAdsToday] = useState<number>(6);
  const DAILY_AD_LIMIT = 6;

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch real balance from Supabase
  const fetchRealBalance = async () => {
    try {
      const {
        data: {
          user
        }
      } = await supabase.auth.getUser();
      if (!user) return;
      const {
        data,
        error
      } = await supabase.from('eco_balances').select('balance_points').eq('user_id', user.id).maybeSingle();
      if (error) {
        console.error('Error fetching balance:', error);
        return;
      }
      if (data) {
        setRealBalance(Number(data.balance_points) || 0);
      }
    } catch (error) {
      console.error('Error in fetchRealBalance:', error);
    }
  };

  // Fetch user profile data
  const fetchUserProfile = async () => {
    try {
      const {
        data: {
          user
        }
      } = await supabase.auth.getUser();
      if (!user) return;
      const {
        data
      } = await supabase.from('profiles').select('full_name, first_name, last_name').eq('id', user.id).maybeSingle();
      if (data) {
        const name = data.full_name || `${data.first_name || ''} ${data.last_name || ''}`.trim() || 'User';
        setUserName(name);
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  };

  // Fetch streak data
  const fetchStreak = async () => {
    try {
      const {
        data: {
          user
        }
      } = await supabase.auth.getUser();
      if (!user) return;
      const {
        data
      } = await supabase.from('user_streaks').select('*').eq('user_id', user.id).maybeSingle();
      if (data) {
        setStreakData({
          currentStreakDays: data.current_streak_days || 365,
          streakStatus: data.streak_status as "full" | "half_dead" | "dead" || "full",
          lastAdWatchedAt: data.last_ad_watched_at
        });
      }
    } catch (error) {
      console.error('Error fetching streak:', error);
    }
  };

  // Fetch remaining daily ads
  const fetchRemainingAds = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const { count } = await supabase
        .from('ad_support_history')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .gte('watched_at', today.toISOString());
      
      setRemainingAdsToday(DAILY_AD_LIMIT - (count || 0));
    } catch (error) {
      console.error('Error fetching remaining ads:', error);
    }
  };

  useEffect(() => {
    fetchRealBalance();
    fetchUserProfile();
    fetchStreak();
    fetchRemainingAds();

    // Enable banner ad
    admobService.showBannerAd();

    // Set up real-time subscription for balance updates
    const channel = supabase.channel('balance-changes').on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'eco_balances'
    }, () => {
      fetchRealBalance();
    }).subscribe();
    return () => {
      supabase.removeChannel(channel);
      // Disable banner ad on unmount
      admobService.hideBannerAd();
    };
  }, []);
  const handleMiningToggle = async () => {
    if (isMining) {
      // Show stats modal when mining is active
      setShowMiningStats(true);
    } else {
      // Show interstitial ad before starting mining
      admobService.showInterstitialAd();
      await startMining();
    }
  };

  const checkDailyAdLimit = async (userId: string): Promise<{ canWatch: boolean; watchedToday: number }> => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const { count } = await supabase
      .from('ad_support_history')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('watched_at', today.toISOString());
    
    const watchedToday = count || 0;
    return { canWatch: watchedToday < DAILY_AD_LIMIT, watchedToday };
  };

  const handleSupportClick = async () => {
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

      // Check daily limit before showing ad
      const { canWatch, watchedToday } = await checkDailyAdLimit(user.id);
      
      if (!canWatch) {
        toast({
          title: "Daily Limit Reached",
          description: `You've watched ${DAILY_AD_LIMIT} ads today. Come back tomorrow for more boosts!`,
        });
        return;
      }

      // Show rewarded ad
      const result = await admobService.showRewardedAd();
      if (result) {
        const boostDurationMs = 30 * 60 * 1000; // 30 minutes
        const maxBoostDurationMs = 3 * 60 * 60 * 1000; // 3 hours cap
        const now = new Date();
        
        // Log the ad watch
        await supabase.from('ad_support_history').insert({
          user_id: user.id,
          reward_amount_ecoin: 0.01,
          boost_created: true,
        });
        
        // Check for existing active boost to stack
        const { data: existingBoosts } = await supabase
          .from('boosts')
          .select('*')
          .eq('user_id', user.id)
          .eq('type', 'ad_reward')
          .gt('expires_at', now.toISOString())
          .order('expires_at', { ascending: false })
          .limit(1);

        let newExpiresAt: Date;
        const remainingAds = DAILY_AD_LIMIT - watchedToday - 1;
        
        if (existingBoosts && existingBoosts.length > 0) {
          const currentExpiry = new Date(existingBoosts[0].expires_at);
          const proposedExpiry = new Date(currentExpiry.getTime() + boostDurationMs);
          const maxExpiry = new Date(now.getTime() + maxBoostDurationMs);
          
          newExpiresAt = proposedExpiry > maxExpiry ? maxExpiry : proposedExpiry;
          
          const currentRemainingMs = currentExpiry.getTime() - now.getTime();
          const atMax = currentRemainingMs >= maxBoostDurationMs - 60000;
          
          if (atMax) {
            toast({
              title: "⏰ Maximum Boost Reached!",
              description: `You've reached the 3-hour boost cap. ${remainingAds} ads remaining today.`,
            });
            return;
          }
          
          await supabase
            .from('boosts')
            .update({ expires_at: newExpiresAt.toISOString() })
            .eq('id', existingBoosts[0].id);

          const totalMinutes = Math.round((newExpiresAt.getTime() - now.getTime()) / 60000);
          toast({
            title: "🚀 Boost Extended!",
            description: `+30 min added! Total: ${totalMinutes} min • ${remainingAds} ads left today`,
          });
        } else {
          newExpiresAt = new Date(now.getTime() + boostDurationMs);
          
          await supabase.from('boosts').insert({
            user_id: user.id,
            type: 'ad_reward',
            value: 1.5,
            expires_at: newExpiresAt.toISOString(),
          });

          toast({
            title: "🚀 1.5x Mining Boost Activated!",
            description: `Boosted for 30 minutes! ${remainingAds} ads remaining today.`,
          });
        }
        
        // Update remaining ads count
        setRemainingAdsToday(remainingAds);
      }
    } catch (error) {
      console.error('Error with rewarded ad:', error);
      toast({
        title: "Ad not available",
        description: "Please try again later.",
        variant: "destructive",
      });
    }
  };
  const getStreakVisuals = () => {
    if (streakData.streakStatus === "full") {
      return {
        icon: "🔥",
        color: "text-primary-bright",
        bgColor: "bg-primary/10",
        label: "Active Streak"
      };
    } else if (streakData.streakStatus === "half_dead") {
      return {
        icon: "⚠️",
        color: "text-orange-500",
        bgColor: "bg-orange-500/10",
        label: "Streak Fading"
      };
    } else {
      return {
        icon: "💀",
        color: "text-red-500",
        bgColor: "bg-red-500/10",
        label: "Streak Lost"
      };
    }
  };
  const streakVisuals = getStreakVisuals();
  return <div className="min-h-screen bg-gradient-to-b from-background via-muted/30 to-background relative pb-24">
      {/* Ambient Eco Particles */}
      <AmbientParticles />
      
      {/* Floating Buttons */}
      

      {/* Main Content */}
      <div className="max-w-md mx-auto px-4 py-6 space-y-6">
        {/* Welcome Message */}
        {userName && <div className="text-center py-2">
            <h2 className="text-2xl font-bold bg-gradient-to-r from-primary to-primary-bright bg-clip-text text-transparent">
              Welcome, {userName}!
            </h2>
          </div>}

        {/* Top Header Bar - Reorganized */}
        <div className="sticky top-0 z-40 bg-card backdrop-blur-xl rounded-2xl px-4 py-4 shadow-lg border border-[hsl(var(--glass-border))]">
          <div className="flex items-center justify-between gap-4">
            {/* Left: Logo */}
            <div className="flex items-center gap-2">
              <img 
                src={ecoLogo} 
                alt="E-Coin Logo" 
                className="w-8 h-8 object-contain"
              />
              <span className="text-lg font-bold bg-gradient-to-r from-primary to-primary-bright bg-clip-text text-transparent">
                E-COIN
              </span>
            </div>
            
            {/* Center: Balance */}
            <div className="text-center flex-1">
              <div className="text-2xl font-bold bg-gradient-to-r from-primary to-primary-bright bg-clip-text text-transparent">
                {realBalance.toFixed(5)}
              </div>
              <div className="text-xs text-muted-foreground font-medium">E-coin Balance</div>
            </div>
            
            {/* Right: Clock, Settings, Theme */}
            <div className="flex items-center gap-2">
              {isAdmin && <Button variant="ghost" size="icon" className="w-10 h-10 rounded-full hover:bg-primary/10 relative" onClick={() => navigate('/admin')} title="Admin Dashboard">
                  <Shield className="w-5 h-5 text-primary animate-pulse" />
                </Button>}
              
              
              
              <ThemeToggle />
              
              
            </div>
          </div>
        </div>

        {/* Speed Tier Section */}
        <div className="bg-gradient-to-r from-primary/10 via-primary-bright/10 to-primary/10 backdrop-blur-sm rounded-xl p-3 border border-[hsl(var(--glass-border))] shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-muted-foreground font-medium">Mining Speed</div>
              <div className="text-2xl font-bold text-primary mt-1">
                {boostMultiplier > 1 ? (
                  <span className="flex items-center gap-2">
                    <span className="text-primary-bright animate-pulse">Boosted ({boostMultiplier}x)</span>
                    <Zap className="w-5 h-5 text-primary-bright" />
                  </span>
                ) : (
                  'Basic (1.0x)'
                )}
              </div>
            </div>
            <Button variant="default" size="sm" onClick={() => setShowSpeedModal(true)} className="relative shadow-lg bg-primary hover:bg-primary-dark overflow-hidden group">
              <div className="absolute inset-0 eco-shimmer opacity-0 group-hover:opacity-100 transition-opacity" />
              <Zap className="w-4 h-4 mr-2 relative z-10" />
              <span className="relative z-10">Upgrade</span>
            </Button>
          </div>
          
          {/* Boost Countdown Timer */}
          <BoostCountdown boostMultiplier={boostMultiplier} />
          
          {/* Remaining Ads Indicator */}
          <div className="flex items-center justify-between mt-3">
            <div className="text-xs text-muted-foreground">
              {boostMultiplier > 1 
                ? 'Watch more ads to extend the boost' 
                : 'Watch an ad below for 1.5x boost'}
            </div>
            <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
              remainingAdsToday > 0 
                ? 'bg-primary/20 text-primary' 
                : 'bg-muted text-muted-foreground'
            }`}>
              <Film className="w-3 h-3" />
              <span>{remainingAdsToday}/{DAILY_AD_LIMIT} ads left</span>
            </div>
          </div>
        </div>

        {/* Mining Section */}
        <div className="relative">
          {/* Central Mining Button with Earth Animation */}
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <MiningEarthButton onClick={handleMiningToggle} isLoading={isLoading} />

            {/* Timer and Status */}
            {isMining && <div className="text-center space-y-2">
                <div className="text-3xl font-mono font-bold text-primary">
                  {formatTimeRemaining()}
                </div>
                <div className="text-sm text-muted-foreground font-medium">
                  Time Remaining
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-center gap-2 text-sm">
                    <Zap className="w-4 h-4 text-primary-bright" />
                    <span className="text-primary-bright font-semibold">
                      {miningRate.toFixed(6)} E-coin/hour
                    </span>
                  </div>
                  <div className="text-lg font-bold text-primary animate-pulse">
                    +{liveEarnings.toFixed(6)} E-coins earned
                  </div>
                </div>
                {/* Ad Boost Button during mining */}
                <div className="mt-4">
                  <AdBoostButton 
                    onBoostActivated={() => {
                      fetchRealBalance();
                      fetchStreak();
                    }}
                  />
                </div>
              </div>}

            {!isMining && <div className="text-center text-muted-foreground text-sm max-w-xs">
                Tap the button above to start your 24-hour mining session
              </div>}
          </div>
        </div>

        {/* Streak Bar */}
        <div className={`rounded-2xl p-5 ${streakVisuals.bgColor} border border-primary/20 shadow-md`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{streakVisuals.icon}</span>
              <div>
                <div className="text-sm font-medium text-muted-foreground">{streakVisuals.label}</div>
                <div className={`text-xl font-bold ${streakVisuals.color}`}>
                  {streakData.currentStreakDays} Days
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {/* Streak Restore Button */}
              <StreakRestoreButton 
                streakStatus={streakData.streakStatus}
                currentStreak={streakData.currentStreakDays}
                onRestore={fetchStreak}
              />
              <div className="text-right">
                <div className="text-xs text-muted-foreground">Progress</div>
                <div className="text-lg font-bold text-primary">{streakData.currentStreakDays}/365</div>
              </div>
            </div>
          </div>
          <div className="relative w-full h-3 bg-muted/50 rounded-full overflow-hidden">
            <div className="absolute left-0 top-0 h-full bg-gradient-to-r from-primary to-primary-bright rounded-full transition-all duration-500" style={{
            width: `${Math.min(100, streakData.currentStreakDays / 365 * 100)}%`
          }} />
          </div>
        </div>

        {/* Support Climate Action Button with Ad */}
        <div className="bg-gradient-to-r from-green-500/10 via-emerald-500/10 to-green-500/10 backdrop-blur-sm rounded-xl p-4 border border-primary/20 shadow-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                <span className="text-lg">🌍</span>
              </div>
              <div>
                <div className="text-sm font-medium text-foreground">Fund Climate Action</div>
                <div className="text-xs text-muted-foreground mt-0.5">Watch an ad to offset carbon emissions</div>
              </div>
            </div>
            <Button 
              variant="default" 
              size="sm" 
              onClick={handleSupportClick}
              className="bg-primary hover:bg-primary-dark shadow-lg"
            >
              <Heart className="w-4 h-4 mr-2" />
              Support
            </Button>
          </div>
        </div>

        {/* Median AdMob Banner Ad Space */}
        <div className="w-full flex justify-center mt-[15px]">
          <div id="median-banner-container" className="w-full h-[60px] bg-muted/20 rounded-lg flex items-center justify-center border border-border/30">
            <span className="text-xs text-muted-foreground/50">Ad space (Median)</span>
          </div>
        </div>
      </div>

      {/* Fixed Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-xl border-t border-[hsl(var(--glass-border))] shadow-2xl z-40">
        <div className="max-w-md mx-auto px-6 py-3">
          <div className="flex items-center justify-around">
            <Button variant="ghost" className="flex flex-col items-center gap-1 hover:bg-primary/10 transition-all relative" onClick={() => navigate('/')}>
              <Home className="w-6 h-6 text-primary" />
              <span className="text-xs font-medium text-primary">Dashboard</span>
              <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-primary rounded-full" />
            </Button>
            
            <Button variant="ghost" className="flex flex-col items-center gap-1 hover:bg-primary/10 transition-all" onClick={() => navigate('/wallet')}>
              <Wallet className="w-6 h-6 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">Wallet</span>
            </Button>
            
            <Button variant="ghost" className="flex flex-col items-center gap-1 hover:bg-primary/10 transition-all" onClick={() => setShowTeamModal(true)}>
              <Users className="w-6 h-6 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">Team</span>
            </Button>
            
            <Button variant="ghost" className="flex flex-col items-center gap-1 hover:bg-primary/10 transition-all" onClick={() => navigate('/settings')}>
              <User className="w-6 h-6 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">Settings</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Modals */}
      
      {/* Chat Modal */}
      <Dialog open={showChatModal} onOpenChange={setShowChatModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-primary" />
              Community Chat
            </DialogTitle>
          </DialogHeader>
          <div className="py-6 text-center">
            <p className="text-muted-foreground mb-4">
              Connect with the E-coin community to share tips, ask questions, and stay updated!
            </p>
            <Button variant="hero" className="w-full">
              Open Chat
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Security Modal */}
      <Dialog open={showSecurityModal} onOpenChange={setShowSecurityModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              Security Status
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-between p-3 bg-primary/10 rounded-lg">
              <span className="text-sm font-medium">Account Verified</span>
              <span className="text-primary">✓</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-primary/10 rounded-lg">
              <span className="text-sm font-medium">2FA Enabled</span>
              <span className="text-primary">✓</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <span className="text-sm font-medium">Backup Phrase</span>
              <Button variant="outline" size="sm">Setup</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Team Modal */}
      <Dialog open={showTeamModal} onOpenChange={setShowTeamModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Your Team
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="text-center mb-6">
              <div className="text-4xl font-bold text-primary mb-2">3</div>
              <div className="text-sm text-muted-foreground">Active Team Members</div>
            </div>
            <Button variant="hero" className="w-full" onClick={() => {
            setShowTeamModal(false);
            setShowInviteModal(true);
          }}>
              <Send className="w-4 h-4 mr-2" />
              Invite More Friends
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Invite Modal - Use ReferralModal Component */}
      <ReferralModal open={showInviteModal} onOpenChange={setShowInviteModal} />

      {/* Speed Tier Modal */}
      <SpeedTierModal open={showSpeedModal} onOpenChange={setShowSpeedModal} currentRate={miningRate} />

      {/* Mining Stats Modal */}
      <MiningStatsModal open={showMiningStats} onClose={() => setShowMiningStats(false)} onUpgrade={() => {
      setShowMiningStats(false);
      setShowSpeedModal(true);
    }} />

      {/* Reward Animation */}
      <RewardAnimation show={showRewardAnimation} amount={rewardAmount} onComplete={() => {
      setShowRewardAnimation(false);
      fetchRealBalance(); // Refresh balance after animation
    }} />

      {/* Referral Success Animation */}
      <ReferralSuccessAnimation show={showReferralSuccess} onComplete={() => setShowReferralSuccess(false)} />
    </div>;
};
export { PiHeaderContent as PiHeader };