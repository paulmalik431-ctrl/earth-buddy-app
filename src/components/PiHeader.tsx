import { useEffect, useState } from "react";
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
import { 
  Shield, 
  MessageCircle, 
  Users, 
  Zap, 
  Send, 
  Clock, 
  Settings, 
  Home,
  Wallet,
  User,
  Play,
  Pause,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { useNavigate } from "react-router-dom";

const PiHeaderContent = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [realBalance, setRealBalance] = useState(0);
  const [userName, setUserName] = useState<string>('');
  const [streakData, setStreakData] = useState({
    currentStreakDays: 365,
    streakStatus: "full" as "full" | "half_dead" | "dead",
    lastAdWatchedAt: null as string | null,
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
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('eco_balances')
        .select('balance_points')
        .eq('user_id', user.id)
        .maybeSingle();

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
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('profiles')
        .select('full_name, first_name, last_name')
        .eq('id', user.id)
        .maybeSingle();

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
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from('user_streaks')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (data) {
        setStreakData({
          currentStreakDays: data.current_streak_days || 365,
          streakStatus: (data.streak_status as "full" | "half_dead" | "dead") || "full",
          lastAdWatchedAt: data.last_ad_watched_at,
        });
      }
    } catch (error) {
      console.error('Error fetching streak:', error);
    }
  };

  useEffect(() => {
    fetchRealBalance();
    fetchUserProfile();
    fetchStreak();

    // Set up real-time subscription for balance updates
    const channel = supabase
      .channel('balance-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'eco_balances'
        },
        () => {
          fetchRealBalance();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleMiningToggle = async () => {
    if (isMining) {
      // Show stats modal when mining is active
      setShowMiningStats(true);
    } else {
      await startMining();
    }
  };

  const getStreakVisuals = () => {
    if (streakData.streakStatus === "full") {
      return {
        icon: "🔥",
        color: "text-primary-bright",
        bgColor: "bg-primary/10",
        label: "Active Streak",
      };
    } else if (streakData.streakStatus === "half_dead") {
      return {
        icon: "⚠️",
        color: "text-orange-500",
        bgColor: "bg-orange-500/10",
        label: "Streak Fading",
      };
    } else {
      return {
        icon: "💀",
        color: "text-red-500",
        bgColor: "bg-red-500/10",
        label: "Streak Lost",
      };
    }
  };

  const streakVisuals = getStreakVisuals();

  const progress = getProgress();

  // Calculate SVG circle properties
  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-muted/30 to-background relative pb-24">
      {/* Ambient Eco Particles */}
      <AmbientParticles />
      
      {/* Fixed Floating Action Buttons - Right Side - Transparent with Glow */}
      <div className="fixed right-4 top-1/2 -translate-y-1/2 z-50 flex flex-col gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="w-14 h-14 rounded-full bg-white/8 dark:bg-white/8 backdrop-blur-xl shadow-[0_0_20px_rgba(0,255,156,0.2)] hover:shadow-[0_0_30px_rgba(0,255,156,0.4)] hover:scale-110 active:scale-95 transition-all duration-300 border border-primary/40 hover:border-primary/60 group"
          onClick={() => setShowChatModal(true)}
          title="Chat"
        >
          <MessageCircle className="w-6 h-6 text-foreground group-hover:text-primary transition-colors" />
        </Button>
        
        <Button
          variant="ghost"
          size="icon"
          className="w-14 h-14 rounded-full bg-white/8 dark:bg-white/8 backdrop-blur-xl shadow-[0_0_20px_rgba(0,255,156,0.2)] hover:shadow-[0_0_30px_rgba(0,255,156,0.4)] hover:scale-110 active:scale-95 transition-all duration-300 border border-primary/40 hover:border-primary/60 group"
          onClick={() => setShowSecurityModal(true)}
          title="Security"
        >
          <Shield className="w-6 h-6 text-foreground group-hover:text-primary transition-colors" />
        </Button>
        
        <Button
          variant="ghost"
          size="icon"
          className="w-14 h-14 rounded-full bg-white/8 dark:bg-white/8 backdrop-blur-xl shadow-[0_0_20px_rgba(0,255,156,0.2)] hover:shadow-[0_0_30px_rgba(0,255,156,0.4)] hover:scale-110 active:scale-95 transition-all duration-300 border border-primary/40 hover:border-primary/60 relative group"
          onClick={() => setShowTeamModal(true)}
          title="Team"
        >
          <Users className="w-6 h-6 text-foreground group-hover:text-primary transition-colors" />
          <span className="absolute -bottom-1 -right-1 bg-primary text-primary-foreground text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold shadow-[0_0_10px_rgba(0,255,156,0.5)]">
            3
          </span>
        </Button>
        
        <Button
          variant="ghost"
          size="icon"
          className="w-14 h-14 rounded-full bg-white/8 dark:bg-white/8 backdrop-blur-xl shadow-[0_0_20px_rgba(0,255,156,0.2)] hover:shadow-[0_0_30px_rgba(0,255,156,0.4)] hover:scale-110 active:scale-95 transition-all duration-300 border border-primary/40 hover:border-primary/60 group"
          title={`${miningRate.toFixed(6)} E-coin/h`}
        >
          <div className="flex flex-col items-center gap-0.5">
            <Zap className="w-5 h-5 text-foreground group-hover:text-primary transition-colors" />
            <span className="text-[9px] font-semibold text-foreground group-hover:text-primary transition-colors">{miningRate.toFixed(6)}</span>
          </div>
        </Button>
        
        <Button
          variant="ghost"
          size="icon"
          className="w-14 h-14 rounded-full bg-white/8 dark:bg-white/8 backdrop-blur-xl shadow-[0_0_20px_rgba(0,255,156,0.2)] hover:shadow-[0_0_30px_rgba(0,255,156,0.4)] hover:scale-110 active:scale-95 transition-all duration-300 border border-primary/40 hover:border-primary/60 group"
          onClick={() => setShowInviteModal(true)}
          title="Invite Friends"
        >
          <Send className="w-6 h-6 text-foreground group-hover:text-primary transition-colors" />
        </Button>
      </div>

      {/* Main Content */}
      <div className="max-w-md mx-auto px-4 py-6 space-y-6">
        {/* Welcome Message */}
        {userName && (
          <div className="text-center py-2">
            <h2 className="text-2xl font-bold bg-gradient-to-r from-primary to-primary-bright bg-clip-text text-transparent">
              Welcome, {userName}!
            </h2>
          </div>
        )}

        {/* Top Header Bar - Reorganized */}
        <div className="sticky top-0 z-40 bg-card backdrop-blur-xl rounded-2xl px-4 py-4 shadow-lg border border-[hsl(var(--glass-border))]">
          <div className="flex items-center justify-between gap-4">
            {/* Left: Logo */}
            <div className="text-lg font-bold bg-gradient-to-r from-primary to-primary-bright bg-clip-text text-transparent eco-breath">
              E-COIN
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
              <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground mr-2">
                <Clock className="w-4 h-4" />
                <span className="font-medium">
                  {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              
              <ThemeToggle />
              
              <Button
                variant="ghost"
                size="icon"
                className="w-10 h-10 rounded-full hover:bg-primary/10"
                onClick={() => navigate('/settings')}
              >
                <Settings className="w-5 h-5 text-muted-foreground" />
              </Button>
            </div>
          </div>
        </div>

        {/* Speed Tier Section */}
        <div className="bg-gradient-to-r from-primary/10 via-primary-bright/10 to-primary/10 backdrop-blur-sm rounded-2xl p-5 border border-[hsl(var(--glass-border))] shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-muted-foreground font-medium">Mining Speed</div>
              <div className="text-2xl font-bold text-primary mt-1">Basic (1.0x)</div>
            </div>
            <Button
              variant="default"
              size="sm"
              onClick={() => setShowSpeedModal(true)}
              className="relative shadow-lg bg-primary hover:bg-primary-dark overflow-hidden group"
            >
              <div className="absolute inset-0 eco-shimmer opacity-0 group-hover:opacity-100 transition-opacity" />
              <Zap className="w-4 h-4 mr-2 relative z-10" />
              <span className="relative z-10">Upgrade</span>
            </Button>
          </div>
          <div className="mt-3 text-xs text-muted-foreground">
            Upgrade to increase your mining rate and earn more E-coins
          </div>
        </div>

        {/* Mining Section */}
        <div className="relative">
          {/* Central Mining Button with Progress Ring */}
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            {/* Mining Button */}
            <div className="relative">
              {/* Progress Ring */}
              {isMining && (
                <svg className="absolute inset-0 w-full h-full -rotate-90" width="220" height="220">
                  <circle
                    cx="110"
                    cy="110"
                    r={radius}
                    stroke="hsl(var(--muted))"
                    strokeWidth="8"
                    fill="none"
                  />
                  <circle
                    cx="110"
                    cy="110"
                    r={radius}
                    stroke="hsl(var(--primary-bright))"
                    strokeWidth="8"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    className="transition-all duration-500"
                  />
                </svg>
              )}
              
              {/* Mining Circle Button with Theme-Aware Gradient */}
              <button
                onClick={handleMiningToggle}
                disabled={isLoading}
                className={`
                  relative w-52 h-52 rounded-full flex flex-col items-center justify-center
                  bg-gradient-to-br from-[hsl(var(--mining-gradient-start))] to-[hsl(var(--mining-gradient-end))]
                  shadow-2xl border-4 border-white/20 dark:border-white/10
                  transition-all duration-500 hover:scale-105
                  ${isMining ? 'mining-active eco-glow' : 'hover:shadow-[0_0_60px_hsl(var(--mining-glow))]'}
                  disabled:opacity-50 disabled:cursor-not-allowed
                `}
                style={{
                  boxShadow: isMining ? '0 0 40px hsl(var(--mining-glow)), 0 0 80px hsl(var(--mining-glow))' : undefined
                }}
              >
                {/* Energy Particles */}
                {isMining && (
                  <>
                    {[...Array(6)].map((_, i) => (
                      <div
                        key={i}
                        className="energy-particle"
                        style={{
                          '--tx': `${Math.cos((i / 6) * Math.PI * 2) * 120}px`,
                          '--ty': `${Math.sin((i / 6) * Math.PI * 2) * 120}px`,
                          animationDelay: `${i * 0.5}s`,
                        } as React.CSSProperties}
                      />
                    ))}
                  </>
                )}

                <div className="relative z-10 flex flex-col items-center justify-center text-white">
                  {isMining ? (
                    <Zap className="w-16 h-16 mb-2 drop-shadow-lg animate-pulse" />
                  ) : (
                    <Play className="w-16 h-16 mb-2 drop-shadow-lg" />
                  )}
                  <span className="text-lg font-bold drop-shadow-md">
                    {isLoading ? 'Loading...' : isMining ? 'View Stats' : 'Start Mining'}
                  </span>
                </div>
              </button>
            </div>

            {/* Timer and Status */}
            {isMining && (
              <div className="text-center space-y-2">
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
              </div>
            )}

            {!isMining && (
              <div className="text-center text-muted-foreground text-sm max-w-xs">
                Tap the button above to start your 24-hour mining session
              </div>
            )}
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
            <div className="text-right">
              <div className="text-xs text-muted-foreground">Target</div>
              <div className="text-lg font-bold text-primary">365 Days</div>
            </div>
          </div>
          <div className="relative w-full h-3 bg-muted/50 rounded-full overflow-hidden">
            <div
              className="absolute left-0 top-0 h-full bg-gradient-to-r from-primary to-primary-bright rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, (streakData.currentStreakDays / 365) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Fixed Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-xl border-t border-[hsl(var(--glass-border))] shadow-2xl z-40">
        <div className="max-w-md mx-auto px-6 py-3">
          <div className="flex items-center justify-around">
            <Button
              variant="ghost"
              className="flex flex-col items-center gap-1 hover:bg-primary/10 transition-all relative"
              onClick={() => navigate('/')}
            >
              <Home className="w-6 h-6 text-primary" />
              <span className="text-xs font-medium text-primary">Dashboard</span>
              <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-primary rounded-full" />
            </Button>
            
            <Button
              variant="ghost"
              className="flex flex-col items-center gap-1 hover:bg-primary/10 transition-all"
              onClick={() => navigate('/wallet')}
            >
              <Wallet className="w-6 h-6 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">Wallet</span>
            </Button>
            
            <Button
              variant="ghost"
              className="flex flex-col items-center gap-1 hover:bg-primary/10 transition-all"
              onClick={() => setShowTeamModal(true)}
            >
              <Users className="w-6 h-6 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">Team</span>
            </Button>
            
            <Button
              variant="ghost"
              className="flex flex-col items-center gap-1 hover:bg-primary/10 transition-all"
              onClick={() => navigate('/settings')}
            >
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
      <ReferralModal 
        open={showInviteModal} 
        onOpenChange={setShowInviteModal}
      />

      {/* Speed Tier Modal */}
      <SpeedTierModal 
        open={showSpeedModal} 
        onOpenChange={setShowSpeedModal}
        currentRate={miningRate}
      />

      {/* Mining Stats Modal */}
      <MiningStatsModal 
        open={showMiningStats}
        onClose={() => setShowMiningStats(false)}
        onUpgrade={() => {
          setShowMiningStats(false);
          setShowSpeedModal(true);
        }}
      />

      {/* Reward Animation */}
      <RewardAnimation 
        show={showRewardAnimation}
        amount={rewardAmount}
        onComplete={() => {
          setShowRewardAnimation(false);
          fetchRealBalance(); // Refresh balance after animation
        }}
      />

      {/* Referral Success Animation */}
      <ReferralSuccessAnimation 
        show={showReferralSuccess}
        onComplete={() => setShowReferralSuccess(false)}
      />
    </div>
  );
};

export { PiHeaderContent as PiHeader };
