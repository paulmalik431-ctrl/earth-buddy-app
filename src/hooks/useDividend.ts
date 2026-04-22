import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuthSession } from "@/hooks/useAuthSession";

const monthStart = () => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString().slice(0, 10);
};

export interface DividendPool {
  id: string;
  month: string;
  total_amount_ecoin: number;
  total_eligible_users: number;
  distributed_at: string | null;
}

export interface CorporateContribution {
  id: string;
  company_name: string;
  contribution_ecoin: number;
  contribution_date: string;
  logo_url: string | null;
  website_url: string | null;
}

export interface DividendDistribution {
  id: string;
  month: string;
  amount_ecoin: number;
  share_score: number;
  paid_at: string | null;
}

export const useDividendPool = () => {
  return useQuery({
    queryKey: ["dividend_pool", "current"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("dividend_pool")
        .select("*")
        .eq("month", monthStart())
        .maybeSingle();
      if (error) throw error;
      return data as DividendPool | null;
    },
    staleTime: 60_000,
  });
};

export const useCorporateContributions = () => {
  return useQuery({
    queryKey: ["dividend_corporate_contributions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("dividend_corporate_contributions")
        .select("*")
        .order("contribution_date", { ascending: false })
        .limit(20);
      if (error) throw error;
      return (data || []) as CorporateContribution[];
    },
    staleTime: 5 * 60_000,
  });
};

export const useUserDividends = () => {
  const { userId } = useAuthSession();
  return useQuery({
    queryKey: ["dividend_distributions", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("dividend_distributions")
        .select("*")
        .eq("user_id", userId!)
        .order("month", { ascending: false });
      if (error) throw error;
      return (data || []) as DividendDistribution[];
    },
    staleTime: 60_000,
  });
};

/**
 * Quick green-action score for a user: counts verified actions and tree plantings
 * over the past 30 days. Used to estimate this month's share.
 */
export const useUserGreenScore = () => {
  const { userId } = useAuthSession();
  return useQuery({
    queryKey: ["user_green_score", userId],
    enabled: !!userId,
    queryFn: async () => {
      const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const [actions, trees] = await Promise.all([
        supabase
          .from("daily_green_actions")
          .select("ecoin_awarded", { count: "exact" })
          .eq("user_id", userId!)
          .eq("verified", true)
          .gte("date", since),
        supabase
          .from("planting_records")
          .select("id", { count: "exact" })
          .eq("user_id", userId!)
          .eq("status", "verified"),
      ]);
      const actionScore = (actions.data || []).reduce(
        (sum, r: any) => sum + Number(r.ecoin_awarded || 0),
        0
      );
      const treeCount = trees.count || 0;
      // weighted score: green actions value + 5 per verified tree
      return Math.max(1, actionScore + treeCount * 5);
    },
    staleTime: 5 * 60_000,
  });
};
