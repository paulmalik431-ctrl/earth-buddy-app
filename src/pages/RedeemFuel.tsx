import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Fuel, MapPin, QrCode, CheckCircle, Loader2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import QRCode from "qrcode";

interface FuelRate {
  country_code: string;
  country_name: string;
  fuel_price_usd: number;
  subsidy_percent: number;
  ecoin_per_liter: number;
  currency_code: string;
  region: string;
}

const generateVoucherCode = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "ECO-";
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

const RedeemFuel = () => {
  const navigate = useNavigate();
  const [rates, setRates] = useState<FuelRate[]>([]);
  const [selectedCountry, setSelectedCountry] = useState("");
  const [liters, setLiters] = useState("");
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [voucher, setVoucher] = useState<{ code: string; qrDataUrl: string } | null>(null);
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { navigate("/auth"); return; }

    const [{ data: ratesData }, { data: balData }] = await Promise.all([
      supabase.from("fuel_subsidy_rates" as any).select("*").eq("is_active", true).order("country_name"),
      supabase.from("eco_balances").select("balance_points").eq("user_id", user.id).maybeSingle(),
    ]);

    if (ratesData) {
      const subsidized = (ratesData as any[]).filter((r: any) => r.subsidy_percent > 0);
      setRates(subsidized);
      // Auto-detect from profile
      const { data: profile } = await supabase.from("profiles").select("country").eq("id", user.id).maybeSingle();
      if (profile?.country) {
        const match = subsidized.find((r: any) => r.country_code === profile.country);
        if (match) setSelectedCountry(match.country_code);
      }
      if (!selectedCountry && subsidized.length > 0) setSelectedCountry(subsidized[0].country_code);
    }
    setBalance(Number(balData?.balance_points) || 0);
    setLoading(false);
  };

  const selectedRate = useMemo(() => rates.find(r => r.country_code === selectedCountry), [rates, selectedCountry]);

  const subsidizedPrice = selectedRate ? selectedRate.fuel_price_usd * (1 - selectedRate.subsidy_percent / 100) : 0;
  const ecoinCost = selectedRate ? Number(liters) * selectedRate.ecoin_per_liter : 0;
  const savings = selectedRate ? Number(liters) * selectedRate.fuel_price_usd * (selectedRate.subsidy_percent / 100) : 0;
  const canRedeem = ecoinCost > 0 && ecoinCost <= balance && Number(liters) > 0;

  const handleRedeem = async () => {
    if (!canRedeem || !selectedRate) return;
    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const code = generateVoucherCode();
      const { error } = await supabase.from("fuel_redemptions" as any).insert({
        user_id: user.id,
        country_code: selectedCountry,
        liters: Number(liters),
        ecoin_amount: ecoinCost,
        subsidy_rate: selectedRate.subsidy_percent,
        fuel_price_at_redemption: selectedRate.fuel_price_usd,
        voucher_code: code,
        status: "pending",
      });
      if (error) throw error;

      const qrDataUrl = await QRCode.toDataURL(code, { width: 256, margin: 2 });
      setVoucher({ code, qrDataUrl });
      toast.success("Voucher generated!");
    } catch (e) {
      toast.error("Failed to generate voucher");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (voucher) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-5">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
            <CheckCircle className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Voucher Ready!</h1>
          <p className="text-sm text-muted-foreground">Show this QR code at any partner gas station</p>
          
          <div className="card-premium p-6 space-y-4">
            <img src={voucher.qrDataUrl} alt="Voucher QR" className="w-48 h-48 mx-auto rounded-xl" />
            <div className="text-xl font-bold font-mono text-primary tracking-wider">{voucher.code}</div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="text-left">
                <p className="text-muted-foreground">Liters</p>
                <p className="font-bold">{liters}L</p>
              </div>
              <div className="text-right">
                <p className="text-muted-foreground">Cost</p>
                <p className="font-bold text-primary">{ecoinCost.toFixed(4)} ECOIN</p>
              </div>
              <div className="text-left">
                <p className="text-muted-foreground">Savings</p>
                <p className="font-bold text-primary">${savings.toFixed(2)}</p>
              </div>
              <div className="text-right">
                <p className="text-muted-foreground">Expires</p>
                <p className="font-bold">24 hours</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <Button onClick={() => { setVoucher(null); setLiters(""); }} variant="outline" className="w-full">
              Generate Another
            </Button>
            <Button onClick={() => navigate("/wallet")} className="w-full">
              Back to Wallet
            </Button>
          </div>
        </div>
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
          <h1 className="text-xl font-bold text-foreground">Redeem for Fuel</h1>
        </div>
      </div>

      <div className="max-w-md mx-auto px-5 py-5 space-y-5">
        {/* Balance */}
        <div className="card-premium p-4 text-center">
          <p className="text-xs text-muted-foreground mb-1">Available ECOIN</p>
          <p className="text-2xl font-bold text-primary font-mono">{balance.toFixed(4)}</p>
        </div>

        {/* Country selector */}
        <Card>
          <CardContent className="pt-6 space-y-3">
            <Label className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary" />
              Select Country
            </Label>
            <div className="relative">
              <button
                onClick={() => setShowCountryDropdown(!showCountryDropdown)}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-border bg-background text-left"
              >
                <span className="text-sm font-medium">
                  {selectedRate ? `${selectedRate.country_name} (${selectedRate.country_code})` : "Select..."}
                </span>
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              </button>
              {showCountryDropdown && (
                <div className="absolute top-full left-0 right-0 z-10 mt-1 max-h-48 overflow-auto rounded-xl border border-border bg-background shadow-lg">
                  {rates.map(r => (
                    <button
                      key={r.country_code}
                      onClick={() => { setSelectedCountry(r.country_code); setShowCountryDropdown(false); }}
                      className="w-full px-4 py-3 text-left text-sm hover:bg-muted/50 transition-colors border-b border-border/30 last:border-0"
                    >
                      <span className="font-medium">{r.country_name}</span>
                      <span className="text-muted-foreground ml-2">— {r.subsidy_percent}% subsidy</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Pricing info */}
        {selectedRate && (
          <Card className="border-primary/20">
            <CardContent className="pt-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Market Price</p>
                  <p className="text-lg font-bold text-foreground">${selectedRate.fuel_price_usd.toFixed(2)}<span className="text-xs text-muted-foreground">/L</span></p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Your Price with ECOIN</p>
                  <p className="text-lg font-bold text-primary">${subsidizedPrice.toFixed(2)}<span className="text-xs text-muted-foreground">/L</span></p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Subsidy</p>
                  <p className="text-lg font-bold text-primary">{selectedRate.subsidy_percent}%</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">ECOIN Rate</p>
                  <p className="text-lg font-bold text-foreground">{selectedRate.ecoin_per_liter}<span className="text-xs text-muted-foreground">/L</span></p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Liters input */}
        <Card>
          <CardContent className="pt-6 space-y-3">
            <Label className="flex items-center gap-2">
              <Fuel className="w-4 h-4 text-primary" />
              How many liters?
            </Label>
            <Input
              type="number"
              placeholder="e.g. 20"
              value={liters}
              onChange={(e) => setLiters(e.target.value)}
              min="1"
              className="text-lg h-12"
            />
            {ecoinCost > 0 && (
              <div className="flex justify-between items-center p-3 rounded-xl bg-primary/5">
                <span className="text-sm text-muted-foreground">Total cost:</span>
                <span className={`text-sm font-bold ${ecoinCost > balance ? 'text-destructive' : 'text-primary'}`}>
                  {ecoinCost.toFixed(4)} ECOIN
                </span>
              </div>
            )}
            {savings > 0 && (
              <div className="flex justify-between items-center p-3 rounded-xl bg-primary/5">
                <span className="text-sm text-muted-foreground">You save:</span>
                <span className="text-sm font-bold text-primary">${savings.toFixed(2)}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Button
          onClick={handleRedeem}
          disabled={!canRedeem || submitting}
          className="w-full h-12 text-base font-semibold"
        >
          {submitting ? (
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
          ) : (
            <QrCode className="w-5 h-5 mr-2" />
          )}
          {submitting ? "Generating..." : "Generate Fuel Voucher"}
        </Button>

        {ecoinCost > balance && Number(liters) > 0 && (
          <p className="text-center text-sm text-destructive">
            Insufficient ECOIN. You need {(ecoinCost - balance).toFixed(4)} more.
          </p>
        )}
      </div>
    </div>
  );
};

export default RedeemFuel;
