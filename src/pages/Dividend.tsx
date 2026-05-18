import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles, Building2, TrendingUp, Users, Coins, ExternalLink } from "lucide-react";
import {
  useDividendPool,
  useCorporateContributions,
  useUserDividends,
  useUserGreenScore,
} from "@/hooks/useDividend";

const fmt = (n: number) =>
  n.toLocaleString(undefined, { maximumFractionDigits: 2 });

export default function Dividend() {
  const { data: pool, isLoading: poolLoading } = useDividendPool();
  const { data: contributions, isLoading: contribLoading } = useCorporateContributions();
  const { data: distributions, isLoading: distLoading } = useUserDividends();
  const { data: greenScore } = useUserGreenScore();

  const lifetimeReceived = useMemo(
    () => (distributions || []).reduce((s, d) => s + Number(d.amount_ecoin || 0), 0),
    [distributions]
  );

  // Estimated share = (user's score / assumed avg score 50) / eligible_users * pool
  // Fallback when no pool: 0
  const estimatedShare = useMemo(() => {
    if (!pool || !greenScore) return 0;
    const eligible = Math.max(1, pool.total_eligible_users || 1);
    const avgScore = 50;
    const userWeight = greenScore / avgScore;
    const baseShare = Number(pool.total_amount_ecoin) / eligible;
    return baseShare * userWeight;
  }, [pool, greenScore]);

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden bg-background pb-[var(--page-bottom-space)]">
      {/* Header */}
      <header className="px-5 pt-8 pb-6">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
            AI Displacement Dividend
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Your AI Dividend</h1>
        <div className="mt-4 flex items-baseline gap-2">
          {distLoading ? (
            <Skeleton className="h-10 w-32" />
          ) : (
            <>
              <span className="text-4xl font-bold text-primary">
                {fmt(lifetimeReceived)}
              </span>
              <span className="text-sm text-muted-foreground">ECOIN received</span>
            </>
          )}
        </div>
      </header>

      <main className="px-5 space-y-4">
        {/* What is it */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="w-4 h-4 text-primary" />
              What is the AI Dividend?
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground leading-relaxed">
            As AI replaces jobs, corporations contribute to a Human Dividend Pool.
            You earn a share every month simply by being an active miner — no matter
            where you live or what you earn.
          </CardContent>
        </Card>

        {/* This Month's Pool */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Coins className="w-4 h-4 text-primary" />
              This Month's Pool
            </CardTitle>
          </CardHeader>
          <CardContent>
            {poolLoading ? (
              <Skeleton className="h-16 w-full" />
            ) : pool ? (
              <div className="space-y-3">
                <div>
                  <div className="text-3xl font-bold">
                    {fmt(Number(pool.total_amount_ecoin))}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    ECOIN in the pool
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Users className="w-3.5 h-3.5" />
                  <span>{fmt(pool.total_eligible_users)} eligible miners</span>
                  {pool.distributed_at && (
                    <Badge variant="secondary" className="ml-auto text-[10px]">
                      Distributed
                    </Badge>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">
                No pool active for this month yet. Corporate partnerships are being
                signed — your first dividend is coming soon.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Your Share */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="w-4 h-4 text-primary" />
              Your Estimated Share
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-primary">
              {fmt(estimatedShare)}{" "}
              <span className="text-base text-muted-foreground font-normal">
                ECOIN
              </span>
            </div>
            <div className="mt-2 text-xs text-muted-foreground leading-relaxed">
              Based on your green action score
              {greenScore ? <> of <strong>{fmt(greenScore)}</strong></> : null}.
              The more verified actions you complete, the larger your share.
            </div>
          </CardContent>
        </Card>

        {/* Corporate Contributors */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="w-4 h-4 text-primary" />
              Corporate Contributors
            </CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-3">
            {contribLoading ? (
              <div className="px-5 space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : (contributions || []).length === 0 ? (
              <div className="px-5 text-sm text-muted-foreground">
                No corporate contributions yet. Be the first to know when companies
                join the pool.
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {(contributions || []).map((c) => (
                  <li
                    key={c.id}
                    className="px-5 py-3 flex items-center gap-3"
                  >
                    {c.logo_url ? (
                      <img
                        src={c.logo_url}
                        alt={c.company_name}
                        loading="lazy"
                        className="w-9 h-9 rounded-lg object-cover bg-muted"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center">
                        <Building2 className="w-4 h-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 font-medium text-sm truncate">
                        {c.company_name}
                        {c.website_url && (
                          <a
                            href={c.website_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-muted-foreground hover:text-foreground"
                            aria-label={`${c.company_name} website`}
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {new Date(c.contribution_date).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </div>
                    </div>
                    <div className="text-sm font-semibold text-primary">
                      +{fmt(Number(c.contribution_ecoin))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <p className="text-[11px] text-center text-muted-foreground py-2 px-4">
          Estimated shares are illustrative until the pool is officially distributed.
        </p>
      </main>
    </div>
  );
}
