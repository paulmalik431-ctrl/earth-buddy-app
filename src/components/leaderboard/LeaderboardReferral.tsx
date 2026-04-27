import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Trophy, Medal, Award, Crown, UserPlus, Share2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface ReferralLeader {
  user_id: string;
  referral_count: number;
  display_name: string;
  rank: number;
}

export const LeaderboardReferral = () => {
  const { toast } = useToast();
  const [leaders, setLeaders] = useState<ReferralLeader[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserRank, setCurrentUserRank] = useState<ReferralLeader | null>(null);
  const [referralCode, setReferralCode] = useState<string>("");

  useEffect(() => {
    fetchReferralLeaderboard();
  }, []);

  const fetchReferralLeaderboard = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;

      // Fetch user's referral code from profiles
      if (user) {
        const { data: userData } = await supabase
          .from("profiles")
          .select("referral_code")
          .eq("id", user.id)
          .maybeSingle();
        if (userData?.referral_code) {
          setReferralCode(userData.referral_code);
        }
      }

      // Get referral counts grouped by inviter
      const { data: referrals, error } = await supabase
        .from("referrals")
        .select("inviter_id")
        .in("status", ["completed", "first_session_complete"]);

      if (error) {
        console.error("Error fetching referrals:", error);
        return;
      }

      // Count referrals per inviter
      const countMap: Record<string, number> = {};
      referrals?.forEach((ref) => {
        countMap[ref.inviter_id] = (countMap[ref.inviter_id] || 0) + 1;
      });

      // Get unique inviter IDs
      const inviterIds = Object.keys(countMap);
      
      if (inviterIds.length === 0) {
        setLeaders([]);
        setLoading(false);
        return;
      }

      // Fetch profiles for display names
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, first_name, full_name, username")
        .in("id", inviterIds);

      // Build leaderboard
      const leaderboard: ReferralLeader[] = inviterIds.map((id) => {
        const profile = profiles?.find((p) => p.id === id);
        return {
          user_id: id,
          referral_count: countMap[id],
          display_name: profile?.first_name || profile?.full_name || profile?.username || "Anonymous",
          rank: 0,
        };
      });

      // Sort by referral count descending
      leaderboard.sort((a, b) => b.referral_count - a.referral_count);

      // Assign ranks
      leaderboard.forEach((leader, idx) => {
        leader.rank = idx + 1;
      });

      // Get top 20
      setLeaders(leaderboard.slice(0, 20));

      // Find current user's rank
      if (user) {
        const userRank = leaderboard.find((l) => l.user_id === user.id);
        setCurrentUserRank(userRank || null);
      }
    } catch (error) {
      console.error("Error fetching referral leaderboard:", error);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="w-5 h-5 text-yellow-400" />;
      case 2:
        return <Medal className="w-5 h-5 text-gray-300" />;
      case 3:
        return <Award className="w-5 h-5 text-amber-600" />;
      default:
        return <span className="w-5 h-5 flex items-center justify-center text-sm font-bold text-muted-foreground">{rank}</span>;
    }
  };

  const getRankStyle = (rank: number) => {
    switch (rank) {
      case 1:
        return "bg-gradient-to-r from-yellow-500/20 to-yellow-600/10 border-yellow-500/30";
      case 2:
        return "bg-gradient-to-r from-gray-400/20 to-gray-500/10 border-gray-400/30";
      case 3:
        return "bg-gradient-to-r from-amber-600/20 to-amber-700/10 border-amber-600/30";
      default:
        return "bg-muted/10 border-border/50";
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse flex items-center gap-3 p-3 bg-muted/10 rounded-lg">
                <div className="w-8 h-8 bg-muted rounded-full"></div>
                <div className="flex-1">
                  <div className="h-4 bg-muted rounded w-24"></div>
                </div>
                <div className="h-4 bg-muted rounded w-12"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Users className="w-5 h-5 text-primary" />
          Top Referrers
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Users ranked by successful referrals
        </p>
      </CardHeader>
      <CardContent className="space-y-2">
        {leaders.length > 0 ? (
          <>
            {leaders.map((leader) => (
              <div
                key={leader.user_id}
                className={`flex items-center justify-between p-3 rounded-lg border ${getRankStyle(leader.rank)} ${
                  currentUserRank?.user_id === leader.user_id ? "ring-2 ring-primary" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                    {getRankIcon(leader.rank)}
                  </div>
                  <div>
                    <div className="font-medium text-foreground text-sm">
                      {leader.display_name}
                      {currentUserRank?.user_id === leader.user_id && (
                        <span className="ml-2 text-xs text-primary">(You)</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-primary font-bold">
                  <Users className="w-4 h-4" />
                  <span>{leader.referral_count}</span>
                </div>
              </div>
            ))}

            {/* Show current user if not in top 20 */}
            {currentUserRank && currentUserRank.rank > 20 && (
              <>
                <div className="text-center text-muted-foreground text-xs py-2">• • •</div>
                <div
                  className={`flex items-center justify-between p-3 rounded-lg border ring-2 ring-primary ${getRankStyle(currentUserRank.rank)}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                      {getRankIcon(currentUserRank.rank)}
                    </div>
                    <div>
                      <div className="font-medium text-foreground text-sm">
                        {currentUserRank.display_name}
                        <span className="ml-2 text-xs text-primary">(You)</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-primary font-bold">
                    <Users className="w-4 h-4" />
                    <span>{currentUserRank.referral_count}</span>
                  </div>
                </div>
              </>
            )}
          </>
        ) : (
          <div className="text-center py-8 space-y-4">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
              <UserPlus className="w-8 h-8 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground mb-1">
                No referrals yet
              </p>
              <p className="text-xs text-muted-foreground">
                Be the first to invite friends and earn 0.05 EcoPoints per referral!
              </p>
            </div>
            <Button
              onClick={() => {
                const link = `${window.location.origin}/?ref=${referralCode}`;
                navigator.clipboard.writeText(link);
                toast({
                  title: "Link copied!",
                  description: "Share this link with friends",
                });
              }}
              disabled={!referralCode}
              className="gap-2"
            >
              <Share2 className="w-4 h-4" />
              Invite Friends
            </Button>
          </div>
        )}

        {/* Incentive Card */}
        <div className="mt-4 bg-primary/5 rounded-lg p-3 border border-primary/20">
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold text-primary">🎯 Climb the ranks!</span> Each successful referral earns you 0.05 EcoPoints.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
