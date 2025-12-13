import { useState, useEffect } from "react";
import { BottomNav } from "@/components/BottomNav";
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

      // Fetch user's referral code
      const { data: userData } = await supabase
        .from("users")
        .select("referral_code")
        .eq("id", user.id)
        .maybeSingle();

      if (userData?.referral_code) {
        setReferralCode(userData.referral_code);
      }

      // Fetch referrals
      const { data: referrals, count } = await supabase
        .from("referrals")
        .select("*, profiles!referrals_invitee_id_fkey(full_name, first_name)", { count: "exact" })
        .eq("inviter_id", user.id)
        .eq("status", "completed");

      if (count) {
        setTeamCount(count);
        setBonusRate((Math.floor(count / 5) * 0.05).toFixed(2) as any);
      }

      if (referrals) {
        setTeamMembers(referrals);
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
    <div className="min-h-screen bg-gradient-to-b from-[#012E1A] to-[#001109] pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-card/95 backdrop-blur-sm border-b border-border px-4 py-4">
        <div className="max-w-md mx-auto">
          <h1 className="text-2xl font-bold text-center bg-gradient-to-r from-primary to-primary-bright bg-clip-text text-transparent flex items-center justify-center gap-2">
            <Trophy className="w-6 h-6 text-primary" />
            Team & Leaderboard
          </h1>
          <button
            onClick={() => window.location.href = "/climate-dashboard"}
            className="mt-2 w-full flex items-center justify-center gap-2 py-2 px-4 bg-primary/10 hover:bg-primary/20 text-primary rounded-lg transition-colors text-sm font-medium"
          >
            🌍 View Live Climate Dashboard
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-md mx-auto px-4 py-6 space-y-6">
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
              <Card className="bg-gradient-to-br from-primary/10 to-card border-primary/30">
                <CardContent className="pt-6 text-center">
                  <Users className="w-10 h-10 text-primary mx-auto mb-2" />
                  <div className="text-3xl font-bold text-foreground">{teamCount}</div>
                  <div className="text-xs text-muted-foreground mt-1">Team Members</div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-primary/10 to-card border-primary/30">
                <CardContent className="pt-6 text-center">
                  <Zap className="w-10 h-10 text-primary mx-auto mb-2" />
                  <div className="text-3xl font-bold text-foreground">+{bonusRate}x</div>
                  <div className="text-xs text-muted-foreground mt-1">Bonus Rate</div>
                </CardContent>
              </Card>
            </div>

        {/* Referral Link Card */}
        <Card className="border-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserPlus className="w-5 h-5 text-primary" />
              Invite Friends
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted/20 rounded-lg p-3">
              <div className="text-xs text-muted-foreground mb-2">Your Referral Link</div>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-xs bg-background/50 px-3 py-2 rounded border border-border overflow-x-auto">
                  {window.location.origin}/?ref={referralCode || "loading..."}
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

            <div className="bg-primary/5 rounded-lg p-4 border border-primary/20">
              <p className="text-sm font-semibold text-primary mb-2">
                💡 How it works:
              </p>
              <ul className="text-xs text-muted-foreground space-y-1.5 leading-relaxed">
                <li>• Share your referral link with friends</li>
                <li>• Earn +0.05x mining bonus per 5 successful invites</li>
                <li>• Your team members also get a welcome bonus</li>
                <li>• No limit on team size or bonus multiplier!</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Team Members List */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Team Members ({teamCount})</CardTitle>
          </CardHeader>
          <CardContent>
            {teamMembers.length > 0 ? (
              <div className="space-y-3">
                {teamMembers.slice(0, 10).map((member, idx) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between p-3 bg-muted/10 rounded-lg border border-border/50"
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
                <Users className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                <p className="text-sm text-muted-foreground">
                  No team members yet. Share your referral link to get started!
                </p>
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

      <BottomNav />
    </div>
  );
};

export default Team;
