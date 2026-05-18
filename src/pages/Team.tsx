import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users, Copy, Trophy, Zap, Globe, Map,
  Archive, UserPlus, Share2, MessageCircle,
  Send, MessageSquare, TrendingUp, Crown
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuthSession } from "@/hooks/useAuthSession";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LeaderboardGlobal } from "@/components/leaderboard/LeaderboardGlobal";
import { LeaderboardReferral } from "@/components/leaderboard/LeaderboardReferral";
import { cn } from "@/lib/utils";

const APP_DOMAIN = 'https://app.ecoapp.co';

const REWARDS = [
  { trigger: "Friend signs up & earns day 1", ecoin: "+0.05 ECOIN" },
  { trigger: "Friend reaches 7-day streak", ecoin: "+0.10 ECOIN" },
  { trigger: "Friend reaches 30-day streak", ecoin: "+0.25 ECOIN" },
  { trigger: "Friend reaches 365-day streak", ecoin: "+1.00 ECOIN" },
];

interface TeamMember {
  id: string;
  invitee_id: string;
  status: string;
  created_at: string;
  profile?: {
    id: string;
    full_name: string | null;
    first_name: string | null;
  };
}

const Team = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { userId, isAuthenticated } = useAuthSession();

  const [referralCode, setReferralCode] = useState("");
  const [teamCount, setTeamCount] = useState(0);
  const [teamEarned, setTeamEarned] = useState(0);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const referralLink = referralCode
    ? `${APP_DOMAIN}/?ref=${referralCode}` : "";
  const shareMsg = `⛏️ I'm earning ECOIN on Eco App — totally free!\nJoin my team and we both earn more.\nMy code: ${referralCode}\n${referralLink}`;

  const fetchTeamData = useCallback(async () => {
    if (!isAuthenticated || !userId) {
      navigate("/auth");
      return;
    }
    try {
      const [profileRes, referralsRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("referral_code")
          .eq("id", userId)
          .maybeSingle(),
        supabase
          .from("referrals")
          .select("id, invitee_id, status, created_at")
          .eq("inviter_id", userId),
      ]);

      if (profileRes.data?.referral_code) {
        setReferralCode(profileRes.data.referral_code);
      }

      const refs = referralsRes.data ?? [];
      const completed = refs.filter(
        (r) => r.status === "completed" || r.status === "first_session_complete"
      );
      const earned = completed.length * 0.05;
      setTeamCount(completed.length);
      setTeamEarned(earned);

      if (completed.length > 0) {
        const ids = completed.map((r) => r.invitee_id);
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, first_name")
          .in("id", ids);
        setTeamMembers(
          completed.map((ref) => ({
            ...ref,
            profile: profiles?.find((p) => p.id === ref.invitee_id),
          }))
        );
      } else {
        setTeamMembers([]);
      }
    } catch (e) {
      console.error("[Team]", e);
    } finally {
      setIsLoading(false);
    }
  }, [userId, isAuthenticated, navigate]);

  useEffect(() => { fetchTeamData(); }, [fetchTeamData]);

  const copyLink = () => {
    navigator.clipboard.writeText(referralLink);
    toast({
      title: "Link copied!",
      description: "Share it to earn ECOIN from their earning",
    });
  };

  const shareWhatsApp = () =>
    window.open(`https://wa.me/?text=${encodeURIComponent(shareMsg)}`, "_blank");
  const shareTelegram = () =>
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(shareMsg)}`,
      "_blank"
    );
  const shareNative = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Join Eco App",
          text: shareMsg,
          url: referralLink,
        });
      } catch {}
    } else copyLink();
  };

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden bg-background pb-[var(--page-bottom-space)]">
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-md border-b border-border/40">
        <div className="flex items-center gap-2 px-4 h-14">
          <Users className="w-5 h-5 text-primary" />
          <h1 className="text-lg font-bold">Team</h1>
        </div>
      </header>

      <main className="px-4 py-4">
        <Tabs defaultValue="invite" className="w-full">
          <TabsList className="grid grid-cols-2 w-full mb-4">
            <TabsTrigger value="invite" className="gap-1.5">
              <UserPlus className="w-3.5 h-3.5" /> Invite
            </TabsTrigger>
            <TabsTrigger value="ranks" className="gap-1.5">
              <Trophy className="w-3.5 h-3.5" /> Ranks
            </TabsTrigger>
          </TabsList>

          {/* INVITE TAB */}
          <TabsContent value="invite" className="space-y-4 mt-0">
            {/* Stats row */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border/50 bg-card p-4">
                <div className="text-2xl font-bold">
                  {isLoading ? "—" : teamCount}
                </div>
                <div className="text-[11px] text-muted-foreground uppercase tracking-wider mt-0.5">
                  Active Members
                </div>
              </div>
              <div className="rounded-xl border border-border/50 bg-gradient-to-br from-primary/10 to-primary/5 p-4">
                <div className="text-2xl font-bold text-primary">
                  {isLoading ? "—" : teamEarned.toFixed(2)}
                </div>
                <div className="text-[11px] text-muted-foreground uppercase tracking-wider mt-0.5">
                  ECOIN Earned
                </div>
              </div>
            </div>

            {/* Referral code + share */}
            <Card className="border-border/50">
              <CardContent className="p-5 space-y-4">
                <div>
                  <div className="text-[11px] text-muted-foreground uppercase tracking-wider mb-2">
                    Your referral code
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 px-4 py-3 rounded-xl bg-muted/40 border border-border/40 font-mono text-base font-bold tracking-wider truncate">
                      {referralCode || "—"}
                    </div>
                    <button
                      onClick={copyLink}
                      disabled={!referralCode}
                      className="p-3 rounded-xl bg-primary text-primary-foreground active:scale-[0.97] touch-manipulation disabled:opacity-50"
                      aria-label="Copy"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="text-[11px] text-muted-foreground uppercase tracking-wider">
                  Share via
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={shareWhatsApp}
                    disabled={!referralCode}
                    className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-border/40 bg-card hover:bg-muted/40 active:scale-[0.97] touch-manipulation disabled:opacity-50"
                  >
                    <MessageCircle className="w-5 h-5 text-green-500" />
                    <span className="text-[11px] font-medium">WhatsApp</span>
                  </button>
                  <button
                    onClick={shareTelegram}
                    disabled={!referralCode}
                    className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-border/40 bg-card hover:bg-muted/40 active:scale-[0.97] touch-manipulation disabled:opacity-50"
                  >
                    <Send className="w-5 h-5 text-blue-500" />
                    <span className="text-[11px] font-medium">Telegram</span>
                  </button>
                  <button
                    onClick={shareNative}
                    disabled={!referralCode}
                    className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-border/40 bg-card hover:bg-muted/40 active:scale-[0.97] touch-manipulation disabled:opacity-50"
                  >
                    <Share2 className="w-5 h-5 text-primary" />
                    <span className="text-[11px] font-medium">More</span>
                  </button>
                </div>
              </CardContent>
            </Card>

            {/* Reward tiers */}
            <Card className="border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-500" />
                  Reward Tiers
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="space-y-2">
                  {REWARDS.map((r, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg bg-muted/30 border border-border/30"
                    >
                      <span className="text-xs text-muted-foreground flex-1">
                        {r.trigger}
                      </span>
                      <span className="text-xs font-bold text-primary shrink-0 tabular-nums">
                        {r.ecoin}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed pt-1">
                  Rewards are credited automatically as your friends earn.
                  No limit on team size.
                </p>
              </CardContent>
            </Card>

            {/* Team members list */}
            {teamMembers.length > 0 && (
              <Card className="border-border/50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">
                    Your Team ({teamCount})
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y divide-border/40">
                    {teamMembers.slice(0, 10).map((m, i) => (
                      <div
                        key={m.id}
                        className="flex items-center gap-3 px-5 py-3"
                      >
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                          {i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold truncate">
                            {m.profile?.full_name ||
                             m.profile?.first_name ||
                             "Member"}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Joined{" "}
                            {new Date(m.created_at).toLocaleDateString()}
                          </div>
                        </div>
                        <div className="text-[11px] font-medium text-primary px-2 py-0.5 rounded-full bg-primary/10 shrink-0">
                          Active
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* LEADERBOARD TAB */}
          <TabsContent value="ranks" className="mt-0">
            <Tabs defaultValue="global" className="w-full">
              <TabsList className="grid grid-cols-2 w-full mb-3">
                <TabsTrigger value="global" className="gap-1.5">
                  <Globe className="w-3.5 h-3.5" /> Global
                </TabsTrigger>
                <TabsTrigger value="referrals" className="gap-1.5">
                  <UserPlus className="w-3.5 h-3.5" /> Referrals
                </TabsTrigger>
              </TabsList>
              <TabsContent value="global" className="mt-0">
                <LeaderboardGlobal />
              </TabsContent>
              <TabsContent value="referrals" className="mt-0">
                <LeaderboardReferral />
              </TabsContent>
            </Tabs>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Team;
