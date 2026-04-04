import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, TrendingDown, Globe, Fuel, Loader2, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

interface FuelRate {
  country_code: string;
  country_name: string;
  fuel_price_usd: number;
  subsidy_percent: number;
  ecoin_per_liter: number;
  region: string;
}

const ArbitrageDashboard = () => {
  const navigate = useNavigate();
  const [rates, setRates] = useState<FuelRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    fetchRates();
  }, []);

  const fetchRates = async () => {
    const { data } = await supabase.from("fuel_subsidy_rates" as any).select("*").eq("is_active", true).order("subsidy_percent", { ascending: false });
    if (data) setRates(data as any[]);
    setLoading(false);
  };

  const regions = ["all", ...new Set(rates.map(r => r.region))];
  const filtered = filter === "all" ? rates : rates.filter(r => r.region === filter);
  const subsidizedCountries = filtered.filter(r => r.subsidy_percent > 0);
  const sourceCountries = filtered.filter(r => r.subsidy_percent === 0);

  // Calculate best arbitrage: cheapest source → highest subsidy destination
  const bestSource = sourceCountries.length > 0 ? sourceCountries.reduce((a, b) => a.fuel_price_usd < b.fuel_price_usd ? a : b) : null;
  const bestDest = subsidizedCountries.length > 0 ? subsidizedCountries.reduce((a, b) => a.subsidy_percent > b.subsidy_percent ? a : b) : null;

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-8">
      <div className="sticky top-0 z-40 bg-background/90 backdrop-blur-xl border-b border-border/50 px-5 py-4 safe-top">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-xl hover:bg-muted/50 transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-xl font-bold text-foreground">Fuel Arbitrage</h1>
        </div>
      </div>

      <div className="max-w-md mx-auto px-5 py-5 space-y-5">
        {/* Hero stat */}
        {bestSource && bestDest && (
          <div className="card-premium p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
              <Globe className="w-4 h-4 text-primary" />
              Best Opportunity
            </div>
            <div className="flex items-center justify-between">
              <div className="text-center">
                <p className="text-xs text-muted-foreground">{bestSource.country_name}</p>
                <p className="text-lg font-bold text-foreground">${bestSource.fuel_price_usd.toFixed(2)}/L</p>
              </div>
              <ArrowRight className="w-5 h-5 text-primary" />
              <div className="text-center">
                <p className="text-xs text-muted-foreground">{bestDest.country_name}</p>
                <p className="text-lg font-bold text-primary">
                  ${(bestDest.fuel_price_usd * (1 - bestDest.subsidy_percent / 100)).toFixed(2)}/L
                </p>
              </div>
            </div>
            <div className="text-center">
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-bold">
                <TrendingDown className="w-4 h-4" />
                Save up to {bestDest.subsidy_percent}%
              </span>
            </div>
          </div>
        )}

        {/* Region filter */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {regions.map(r => (
            <button
              key={r}
              onClick={() => setFilter(r)}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-medium transition-colors ${
                filter === r 
                  ? "bg-primary text-primary-foreground" 
                  : "bg-muted/50 text-muted-foreground hover:bg-muted"
              }`}
            >
              {r === "all" ? "All Regions" : r}
            </button>
          ))}
        </div>

        {/* Subsidized markets */}
        {subsidizedCountries.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Fuel className="w-4 h-4 text-primary" />
              Subsidized Markets
            </h2>
            {subsidizedCountries.map(r => {
              const subsidizedPrice = r.fuel_price_usd * (1 - r.subsidy_percent / 100);
              return (
                <Card key={r.country_code} className="overflow-hidden">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="font-semibold text-foreground">{r.country_name}</p>
                        <p className="text-xs text-muted-foreground">{r.region}</p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-bold">
                        -{r.subsidy_percent}%
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div>
                        <p className="text-[10px] text-muted-foreground">Market</p>
                        <p className="text-sm font-bold text-foreground">${r.fuel_price_usd.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground">With ECOIN</p>
                        <p className="text-sm font-bold text-primary">${subsidizedPrice.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground">ECOIN/L</p>
                        <p className="text-sm font-bold text-foreground">{r.ecoin_per_liter}</p>
                      </div>
                    </div>
                    {/* Savings bar */}
                    <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${r.subsidy_percent}%` }} />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Source markets */}
        {sourceCountries.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Purchase Markets (No Subsidy)</h2>
            {sourceCountries.map(r => (
              <Card key={r.country_code}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-foreground">{r.country_name}</p>
                    <p className="text-xs text-muted-foreground">{r.region}</p>
                  </div>
                  <p className="text-lg font-bold text-foreground">${r.fuel_price_usd.toFixed(2)}/L</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Button onClick={() => navigate("/redeem-fuel")} className="w-full h-12">
          <Fuel className="w-5 h-5 mr-2" />
          Redeem Fuel Now
        </Button>
      </div>
    </div>
  );
};

export default ArbitrageDashboard;
