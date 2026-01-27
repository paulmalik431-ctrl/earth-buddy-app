import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, Copy, UserPlus, Zap, Calendar, Trophy, Globe, Map, Archive } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { LeaderboardGlobal } from "@/components/leaderboard/LeaderboardGlobal";
import { LeaderboardRegional } from "@/components/leaderboard/LeaderboardRegional";
import { LeaderboardContinental } from "@/components/leaderboard/LeaderboardContinental";
import { LeaderboardArchive } from "@/components/leaderboard/LeaderboardArchive";
import { LeaderboardReferral } from "@/components/leaderboard/LeaderboardReferral";
import { ReferralStats } from "@/components/ReferralStats";
import { BannerAdSlot } from "@/components/ads/BannerAdSlot";
import { BottomNav } from "@/components/BottomNav";

const Team = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [referralCode, setReferralCode] = useState("");
  const [teamCount, setTeamCount] = useState(0);
  const [bonusRate, setBonusRate] = useState(0);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);

  useEffect(() => {
    fetchTeamData();
  }, []);

  const fetchTeamData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      // Fetch user's referral code from profiles
      const { data: userData } = await supabase
        .from("profiles")
        .select("referral_code")
        .eq("id", user.id)
        .maybeSingle();

      if (userData?.referral_code) {
        setReferralCode(userData.referral_code);
      }

      // Fetch referrals - use manual join since no FK exists
      const { data: referrals } = await supabase
        .from("referrals")
        .select("id, invitee_id, status, created_at")
        .eq("inviter_id", user.id);

      const completedReferrals = referrals?.filter(
        r => r.status === "completed" || r.status === "first_session_complete"
      ) || [];
      
      setTeamCount(completedReferrals.length);

      // Fetch profile data for completed referrals
      if (completedReferrals.length > 0) {
        const inviteeIds = completedReferrals.map(r => r.invitee_id);
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, first_name")
          .in("id", inviteeIds);

        // Merge profiles with referrals
        const membersWithProfiles = completedReferrals.map(ref => ({
          ...ref,
          profiles: profiles?.find(p => p.id === ref.invitee_id)
        }));
        setTeamMembers(membersWithProfiles);
      } else {
        setTeamMembers([]);
      }
    } catch (error) {
      console.error("Error fetching team data:", error);
    }
  };

  const copyReferralLink = () => {
    const link = `${window.location.origin}/?ref=${referralCode}`;
    navigator.clipboard.writeText(link);
    toast({
      title: "✅ Link Copied!",
      description: "Share this link with friends to invite them",
    });
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-card border-b border-border px-4 py-4">
        <div className="max-w-md mx-auto">
          <h1 className="text-2xl font-bold text-center text-foreground flex items-center justify-center gap-2">
            <Trophy className="w-6 h-6 text-primary" />
            Team & Leaderboard
          </h1>
          <button
            onClick={() => window.location.href = "/climate-dashboard"}
            className="mt-2 w-full flex items-center justify-center gap-2 py-2 px-4 bg-muted hover:bg-muted/80 text-primary rounded-xl transition-colors text-sm font-medium border border-border"
          >
            🌍 View Live Climate Dashboard
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-md mx-auto px-4 py-6 space-y-4">
        <Tabs defaultValue="my-team" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="my-team" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              My Team
            </TabsTrigger>
            <TabsTrigger value="leaderboard" className="flex items-center gap-2">
              <Trophy className="w-4 h-4" />
              Leaderboard
            </TabsTrigger>
          </TabsList>

          {/* My Team Tab */}
          <TabsContent value="my-team" className="space-y-6">
            {/* Referral Stats Dashboard */}
            <ReferralStats />

            {/* Team Stats */}
            <div className="grid grid-cols-2 gap-4">
              <Card className="card-premium">
                <CardContent className="pt-6 text-center">
                  <Users className="w-10 h-10 text-primary mx-auto mb-2" />
                  <div className="text-3xl font-bold text-foreground">{teamCount}</div>
                  <div className="text-xs text-muted-foreground mt-1">Team Members</div>
                </CardContent>
              </Card>

              <Card className="card-premium">
                <CardContent className="pt-6 text-center">
                  <Zap className="w-10 h-10 text-primary mx-auto mb-2" />
                  <div className="text-3xl font-bold text-primary">{(teamCount * 0.05).toFixed(2)}</div>
                  <div className="text-xs text-muted-foreground mt-1">ECOIN Earned</div>
                </CardContent>
              </Card>
            </div>

        {/* Referral Link Card */}
        <Card className="card-premium">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserPlus className="w-5 h-5 text-primary" />
              Invite Friends
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-surface rounded-lg p-3">
              <div className="text-xs text-muted-foreground mb-2">Your Referral Code</div>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-sm font-mono bg-background px-3 py-2 rounded border border-border overflow-x-auto text-primary">
                  {referralCode || "loading..."}
                </code>
                <Button
                  size="sm"
                  variant="default"
                  onClick={copyReferralLink}
                  disabled={!referralCode}
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="bg-surface rounded-lg p-4 border border-border/50">
              <p className="text-sm font-semibold text-foreground mb-2">
                💡 How it works
              </p>
              <ul className="text-xs text-muted-foreground space-y-1.5 leading-relaxed">
                <li>• Share your referral code with friends</li>
                <li>• When they sign up and start mining, you earn <span className="text-primary font-medium">0.05 ECOIN</span></li>
                <li>• No limit on how many friends you can invite!</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Team Members List */}
        <Card className="card-premium">
          <CardHeader>
            <CardTitle className="text-lg">Team Members ({teamCount})</CardTitle>
          </CardHeader>
          <CardContent>
            {teamMembers.length > 0 ? (
              <div className="space-y-3">
                {teamMembers.slice(0, 10).map((member, idx) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between p-3 bg-surface rounded-lg border border-border/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                        {idx + 1}
                      </div>
                      <div>
                        <div className="font-medium text-foreground text-sm">
                          {member.profiles?.full_name ||
                            member.profiles?.first_name ||
                            "Team Member"}
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          Joined {new Date(member.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-primary">Active</div>
                  </div>
                ))}
                {teamMembers.length > 10 && (
                  <div className="text-center text-sm text-muted-foreground pt-2">
                    +{teamMembers.length - 10} more members
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-surface rounded-full flex items-center justify-center mx-auto mb-3">
                  <Users className="w-8 h-8 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground mb-1">
                  No team members yet
                </p>
                <p className="text-xs text-muted-foreground mb-4">
                  Share your referral code to get started!
                </p>
                <Button onClick={copyReferralLink} variant="outline" size="sm">
                  <Copy className="w-4 h-4 mr-2" />
                  Copy Referral Link
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
          </TabsContent>

          {/* Leaderboard Tab */}
          <TabsContent value="leaderboard" className="space-y-6">
            <Tabs defaultValue="referrals" className="w-full">
              <TabsList className="grid w-full grid-cols-5 mb-4">
                <TabsTrigger value="referrals" className="text-xs px-1">
                  <Users className="w-3 h-3 mr-0.5" />
                  Refs
                </TabsTrigger>
                <TabsTrigger value="global" className="text-xs px-1">
                  <Globe className="w-3 h-3 mr-0.5" />
                  Global
                </TabsTrigger>
                <TabsTrigger value="regional" className="text-xs px-1">
                  <Map className="w-3 h-3 mr-0.5" />
                  Region
                </TabsTrigger>
                <TabsTrigger value="continental" className="text-xs px-1">
                  🌍
                </TabsTrigger>
                <TabsTrigger value="archive" className="text-xs px-1">
                  <Archive className="w-3 h-3 mr-0.5" />
                  Past
                </TabsTrigger>
              </TabsList>

              <TabsContent value="referrals">
                <LeaderboardReferral />
              </TabsContent>

              <TabsContent value="global">
                <LeaderboardGlobal />
              </TabsContent>

              <TabsContent value="regional">
                <LeaderboardRegional />
              </TabsContent>

              <TabsContent value="continental">
                <LeaderboardContinental />
              </TabsContent>

              <TabsContent value="archive">
                <LeaderboardArchive />
              </TabsContent>
            </Tabs>
          </TabsContent>
        </Tabs>
      </div>

      {/* Banner ad above bottom nav */}
      <BannerAdSlot className="fixed bottom-16 left-0 right-0 z-30" />
      
      <BottomNav />
    </div>
  );
};

export default Team;
