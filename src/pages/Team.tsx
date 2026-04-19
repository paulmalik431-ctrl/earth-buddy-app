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
import { useAuthSession } from "@/hooks/useAuthSession";
// BottomNav is rendered by TabShell in App.tsx

const Team = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { userId, isAuthenticated } = useAuthSession();
  const [referralCode, setReferralCode] = useState("");
  const [teamCount, setTeamCount] = useState(0);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);

  useEffect(() => { fetchTeamData(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [userId, isAuthenticated]);

  const fetchTeamData = async () => {
    if (!isAuthenticated || !userId) { navigate("/auth"); return; }
    const user = { id: userId };
    const { data: profile } = await supabase.from("profiles").select("referral_code").eq("id", user.id).maybeSingle();
    if (profile?.referral_code) setReferralCode(profile.referral_code);
    const { data: referrals } = await supabase.from("referrals").select("id, invitee_id, status, created_at").eq("inviter_id", user.id);
    const completed = referrals?.filter(r => r.status === "completed" || r.status === "first_session_complete") || [];
    setTeamCount(completed.length);
    if (completed.length > 0) {
      const ids = completed.map(r => r.invitee_id);
      const { data: profiles } = await supabase.from("profiles").select("id, full_name, first_name").in("id", ids);
      setTeamMembers(completed.map(ref => ({ ...ref, profiles: profiles?.find(p => p.id === ref.invitee_id) })));
    } else { setTeamMembers([]); }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/?ref=${referralCode}`);
    toast({ title: "✅ Link Copied!", description: "Share with friends to earn ECOIN" });
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/90 backdrop-blur-xl border-b border-border/50 px-5 py-4 safe-top">
        <div className="max-w-md mx-auto flex items-center justify-center gap-2">
          <Trophy className="w-5 h-5 text-primary" />
          <h1 className="text-xl font-bold text-foreground">Team & Leaderboard</h1>
        </div>
      </div>

      <div className="max-w-md mx-auto px-5 py-5 space-y-5">
        <Tabs defaultValue="my-team" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-5 h-11">
            <TabsTrigger value="my-team" className="flex items-center gap-1.5 text-sm font-medium">
              <Users className="w-4 h-4" /> My Team
            </TabsTrigger>
            <TabsTrigger value="leaderboard" className="flex items-center gap-1.5 text-sm font-medium">
              <Trophy className="w-4 h-4" /> Leaderboard
            </TabsTrigger>
          </TabsList>

          <TabsContent value="my-team" className="space-y-5">
            <ReferralStats />

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className="card-premium p-5 text-center">
                <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-2">
                  <Users className="w-6 h-6 text-primary" />
                </div>
                <div className="text-2xl font-bold text-foreground">{teamCount}</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">Team Members</div>
              </div>
              <div className="card-premium p-5 text-center">
                <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-2">
                  <Zap className="w-6 h-6 text-primary" />
                </div>
                <div className="text-2xl font-bold text-primary">{(teamCount * 0.05).toFixed(2)}</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">ECOIN Earned</div>
              </div>
            </div>

            {/* Invite card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-primary" />
                  Invite Friends
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-xl bg-muted/30 p-3">
                  <p className="text-[11px] text-muted-foreground mb-1.5">Your Referral Code</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 text-sm font-mono bg-background px-3 py-2 rounded-lg border border-border text-primary truncate">
                      {referralCode || "loading..."}
                    </code>
                    <Button size="sm" onClick={copyLink} disabled={!referralCode} className="shrink-0">
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <div className="rounded-xl bg-muted/20 p-4 border border-border/30 space-y-2.5">
                  <p className="text-sm font-semibold text-foreground">Referral rewards</p>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">Friend signs up & mines</span>
                    <span className="text-primary font-semibold tabular-nums">+0.05 ECOIN</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">Friend mines for 7 days</span>
                    <span className="text-primary font-semibold tabular-nums">+0.10 ECOIN</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">Friend mines for 30 days</span>
                    <span className="text-primary font-semibold tabular-nums">+0.25 ECOIN</span>
                  </div>
                  <div className="flex justify-between items-center text-xs pt-2 border-t border-border/40">
                    <span className="text-foreground font-medium">10 active friends =</span>
                    <span className="text-primary font-bold tabular-nums">~4 ECOIN/mo</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed pt-1">
                    No limit on invites. Team earnings are passive — they mine, you earn.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Members */}
            <Card>
              <CardHeader>
                <CardTitle>Team Members ({teamCount})</CardTitle>
              </CardHeader>
              <CardContent>
                {teamMembers.length > 0 ? (
                  <div className="space-y-2">
                    {teamMembers.slice(0, 10).map((m, i) => (
                      <div key={m.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/20 border border-border/30">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center text-primary font-bold text-sm">{i + 1}</div>
                          <div>
                            <p className="text-sm font-medium text-foreground">{m.profiles?.full_name || m.profiles?.first_name || "Member"}</p>
                            <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(m.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-primary">Active</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10">
                    <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-3">
                      <Users className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <p className="text-sm font-medium text-foreground mb-1">No team members yet</p>
                    <p className="text-xs text-muted-foreground mb-4">Share your code to get started</p>
                    <Button onClick={copyLink} variant="outline" size="sm">
                      <Copy className="w-4 h-4 mr-2" /> Copy Referral Link
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="leaderboard" className="space-y-5">
            <Tabs defaultValue="referrals" className="w-full">
              <TabsList className="grid w-full grid-cols-5 mb-4">
                <TabsTrigger value="referrals" className="text-xs px-1"><Users className="w-3 h-3 mr-0.5" />Refs</TabsTrigger>
                <TabsTrigger value="global" className="text-xs px-1"><Globe className="w-3 h-3 mr-0.5" />Global</TabsTrigger>
                <TabsTrigger value="regional" className="text-xs px-1"><Map className="w-3 h-3 mr-0.5" />Region</TabsTrigger>
                <TabsTrigger value="continental" className="text-xs px-1">🌍</TabsTrigger>
                <TabsTrigger value="archive" className="text-xs px-1"><Archive className="w-3 h-3 mr-0.5" />Past</TabsTrigger>
              </TabsList>
              <TabsContent value="referrals"><LeaderboardReferral /></TabsContent>
              <TabsContent value="global"><LeaderboardGlobal /></TabsContent>
              <TabsContent value="regional"><LeaderboardRegional /></TabsContent>
              <TabsContent value="continental"><LeaderboardContinental /></TabsContent>
              <TabsContent value="archive"><LeaderboardArchive /></TabsContent>
            </Tabs>
          </TabsContent>
        </Tabs>

        <BannerAdSlot className="rounded-2xl overflow-hidden" />
      </div>
    </div>
  );
};

export default Team;
