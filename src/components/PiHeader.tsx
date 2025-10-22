import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "./ui/button";
import { useToast } from "@/hooks/use-toast";
import { useMiningSession } from "@/hooks/useMiningSession";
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
  ChevronRight,
  X,
  Copy,
  Share2,
  TrendingUp,
  Play,
  Pause
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { useNavigate } from "react-router-dom";
import { admobService } from "@/services/admobService";

export const PiHeader = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [realBalance, setRealBalance] = useState(0);
  const [streakData, setStreakData] = useState({
    currentStreakDays: 365,
    streakStatus: "full" as "full" | "half_dead" | "dead",
    lastAdWatchedAt: null as string | null,
  });
  
  // Use the mining session hook
  const { 
    isMining, 
    isLoading, 
    currentSession, 
    formatTimeRemaining, 
    getProgress,
    startMining, 
    stopMining 
  } = useMiningSession();
  
  // Modal states
  const [showChatModal, setShowChatModal] = useState(false);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showBoostModal, setShowBoostModal] = useState(false);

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
      await stopMining();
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

  // Calculate mining rate
  const miningRate = isMining ? 0.09 : 0;
  const progress = getProgress();

  // Calculate SVG circle properties
  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-muted/30 to-background relative pb-24">
      {/* Fixed Floating Action Buttons - Right Side */}
      <div className="fixed right-4 top-1/2 -translate-y-1/2 z-50 flex flex-col gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="w-14 h-14 rounded-full bg-white/95 backdrop-blur-md shadow-lg hover:shadow-2xl hover:scale-110 transition-all duration-300 border border-primary/20"
          onClick={() => setShowChatModal(true)}
          title="Chat"
        >
          <MessageCircle className="w-6 h-6 text-primary" />
        </Button>
        
        <Button
          variant="ghost"
          size="icon"
          className="w-14 h-14 rounded-full bg-white/95 backdrop-blur-md shadow-lg hover:shadow-2xl hover:scale-110 transition-all duration-300 border border-primary/20"
          onClick={() => setShowSecurityModal(true)}
          title="Security"
        >
          <Shield className="w-6 h-6 text-primary" />
        </Button>
        
        <Button
          variant="ghost"
          size="icon"
          className="w-14 h-14 rounded-full bg-white/95 backdrop-blur-md shadow-lg hover:shadow-2xl hover:scale-110 transition-all duration-300 border border-primary/20 relative"
          onClick={() => setShowTeamModal(true)}
          title="Team"
        >
          <Users className="w-6 h-6 text-primary" />
          <span className="absolute -bottom-1 -right-1 bg-primary text-primary-foreground text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold shadow-md">
            3
          </span>
        </Button>
        
        <Button
          variant="ghost"
          size="icon"
          className="w-14 h-14 rounded-full bg-white/95 backdrop-blur-md shadow-lg hover:shadow-2xl hover:scale-110 transition-all duration-300 border border-primary/20"
          title={`${miningRate.toFixed(2)} ECO/h`}
        >
          <div className="flex flex-col items-center gap-0.5">
            <Zap className="w-5 h-5 text-primary" />
            <span className="text-[10px] font-semibold text-primary">{miningRate.toFixed(2)}</span>
          </div>
        </Button>
        
        <Button
          variant="ghost"
          size="icon"
          className="w-14 h-14 rounded-full bg-white/95 backdrop-blur-md shadow-lg hover:shadow-2xl hover:scale-110 transition-all duration-300 border border-primary/20"
          onClick={() => setShowInviteModal(true)}
          title="Invite Friends"
        >
          <Send className="w-6 h-6 text-primary" />
        </Button>
      </div>

      {/* Main Content */}
      <div className="max-w-md mx-auto px-4 py-6 space-y-6">
        {/* Top Header Bar - Sticky */}
        <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg rounded-2xl px-6 py-4 shadow-lg border border-primary/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span className="font-medium">
                {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            
            <div className="text-center flex-1">
              <div className="text-2xl font-bold bg-gradient-to-r from-primary to-primary-bright bg-clip-text text-transparent">
                {realBalance.toFixed(5)}
              </div>
              <div className="text-xs text-muted-foreground font-medium">ECO Balance</div>
            </div>
            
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

        {/* Lockup Boost Section */}
        <div className="bg-gradient-to-r from-primary/10 via-primary-bright/10 to-primary/10 backdrop-blur-sm rounded-2xl p-4 border border-primary/20 shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-muted-foreground font-medium">Current Lockup Boost</div>
              <div className="text-2xl font-bold text-primary mt-1">100.00%</div>
            </div>
            <Button
              variant="hero"
              size="sm"
              onClick={() => setShowBoostModal(true)}
              className="shadow-lg"
            >
              <TrendingUp className="w-4 h-4 mr-2" />
              Increase
            </Button>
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
              
              {/* Mining Circle Button */}
              <button
                onClick={handleMiningToggle}
                disabled={isLoading}
                className={`
                  relative w-52 h-52 rounded-full flex flex-col items-center justify-center
                  bg-gradient-to-br from-primary via-primary-bright to-primary
                  shadow-2xl border-4 border-white/20
                  transition-all duration-500 hover:scale-105
                  ${isMining ? 'mining-active' : 'hover:shadow-3xl'}
                  disabled:opacity-50 disabled:cursor-not-allowed
                `}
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
                    <Pause className="w-16 h-16 mb-2 drop-shadow-lg" />
                  ) : (
                    <Play className="w-16 h-16 mb-2 drop-shadow-lg" />
                  )}
                  <span className="text-lg font-bold drop-shadow-md">
                    {isLoading ? 'Loading...' : isMining ? 'Mining...' : 'Start Mining'}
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
                <div className="flex items-center justify-center gap-2 text-sm">
                  <Zap className="w-4 h-4 text-primary-bright" />
                  <span className="text-primary-bright font-semibold">
                    Mining at {miningRate.toFixed(2)} ECO/hour
                  </span>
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
      <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-lg border-t border-primary/10 shadow-2xl z-40">
        <div className="max-w-md mx-auto px-6 py-3">
          <div className="flex items-center justify-around">
            <Button
              variant="ghost"
              className="flex flex-col items-center gap-1 hover:bg-primary/10 transition-all"
              onClick={() => navigate('/')}
            >
              <Home className="w-6 h-6 text-primary" />
              <span className="text-xs font-medium text-primary">Dashboard</span>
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
              Connect with the ECO community to share tips, ask questions, and stay updated!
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

      {/* Invite Modal */}
      <Dialog open={showInviteModal} onOpenChange={setShowInviteModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="w-5 h-5 text-primary" />
              Invite Friends
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="p-4 bg-muted/50 rounded-lg">
              <p className="text-sm text-center mb-3">Your Referral Link</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value="https://ecoapp.com/ref/YOUR-CODE"
                  className="flex-1 px-3 py-2 bg-background border border-border rounded-md text-sm"
                />
                <Button
                  size="icon"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText("https://ecoapp.com/ref/YOUR-CODE");
                    toast({ title: "Copied!", description: "Referral link copied to clipboard" });
                  }}
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <Button variant="hero" className="w-full">
              <Share2 className="w-4 h-4 mr-2" />
              Share via Social Media
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Boost Modal */}
      <Dialog open={showBoostModal} onOpenChange={setShowBoostModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Increase Boost
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="p-4 bg-primary/10 rounded-lg text-center">
              <div className="text-2xl font-bold text-primary mb-2">100.00%</div>
              <div className="text-sm text-muted-foreground">Current Boost Level</div>
            </div>
            <p className="text-sm text-muted-foreground text-center">
              Lock more ECO tokens to increase your mining rate multiplier
            </p>
            <Button variant="hero" className="w-full">
              Lock ECO Tokens
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
