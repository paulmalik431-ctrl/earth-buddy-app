import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Zap, Crown, Shield, Fuel, BarChart3, Bell, TrendingUp, Copy, CheckCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBoostSubscription } from "@/hooks/useBoostSubscription";
import { toast } from "sonner";

const ECO_WALLET_ADDRESS = "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18";

const PERKS = [
  { icon: Zap, title: "2x Mining Speed", desc: "Earn 1 ECOIN per 12h session (2/day)" },
  { icon: TrendingUp, title: "25% Purchase Bonus", desc: "Extra 25% ECOIN on every purchase" },
  { icon: Shield, title: "Zero Fees", desc: "No fees on fuel redemptions & arbitrage" },
  { icon: Fuel, title: "+10% Fuel Discount", desc: "Extra 10% off on fuel subsidies" },
  { icon: Crown, title: "Daily Streak Bonus", desc: "+0.5 ECOIN/day for consecutive mining" },
  { icon: Bell, title: "Premium Alerts", desc: "Real-time arbitrage price gap notifications" },
  { icon: BarChart3, title: "1M Purchase Limit", desc: "Buy up to 1,000,000 ECOIN per transaction" },
  { icon: Shield, title: "No Mining Ads", desc: "No interstitial ads during mining sessions" },
];

const BoostSubscription = () => {
  const navigate = useNavigate();
  const { isActive, daysRemaining, subscribe, cancel, isLoading } = useBoostSubscription();
  const [txHash, setTxHash] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyAddress = () => {
    navigator.clipboard.writeText(ECO_WALLET_ADDRESS);
    setCopied(true);
    toast.success("Wallet address copied!");
    setTimeout(() => setCopied(false), 3000);
  };

  const handleSubscribe = async () => {
    setIsSubmitting(true);
    const success = await subscribe(txHash || undefined);
    if (success) {
      toast.success("🚀 Boost subscription activated! Enjoy premium perks.");
    } else {
      toast.error("Failed to activate subscription. Try again.");
    }
    setIsSubmitting(false);
  };

  const handleCancel = async () => {
    const success = await cancel();
    if (success) toast.success("Auto-renew disabled. Boost active until expiry.");
    else toast.error("Failed to update subscription.");
  };

  return (
    <div className="min-h-screen bg-background pb-8">
      <div className="sticky top-0 z-40 bg-background/90 backdrop-blur-xl border-b border-border/50 px-5 py-4 safe-top">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-xl hover:bg-muted/50 transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-xl font-bold text-foreground">Boost Premium</h1>
          <Crown className="w-5 h-5 text-yellow-500" />
        </div>
      </div>

      <div className="max-w-md mx-auto px-5 py-5 space-y-5">
        {/* Status Card */}
        {isActive ? (
          <div className="card-premium p-6 text-center border-2 border-primary/30 bg-primary/5">
            <Crown className="w-10 h-10 text-yellow-500 mx-auto mb-3" />
            <h2 className="text-xl font-bold text-foreground mb-1">Boost Active</h2>
            <p className="text-sm text-muted-foreground">{daysRemaining} days remaining</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-primary/10 p-3 text-center">
                <div className="text-lg font-bold text-primary">2x</div>
                <div className="text-[10px] text-muted-foreground">Mining Speed</div>
              </div>
              <div className="rounded-xl bg-primary/10 p-3 text-center">
                <div className="text-lg font-bold text-primary">0%</div>
                <div className="text-[10px] text-muted-foreground">Fees</div>
              </div>
            </div>
            <Button variant="outline" className="mt-4 w-full" onClick={handleCancel}>
              Cancel Auto-Renew
            </Button>
          </div>
        ) : (
          <div className="card-premium p-6 text-center">
            <Crown className="w-12 h-12 text-yellow-500 mx-auto mb-3" />
            <h2 className="text-2xl font-bold text-foreground mb-1">Go Premium</h2>
            <div className="flex items-baseline justify-center gap-1 mb-2">
              <span className="text-4xl font-bold text-primary">$100</span>
              <span className="text-muted-foreground">/month</span>
            </div>
            <p className="text-sm text-muted-foreground">Unlock 2x mining, zero fees, and more</p>
          </div>
        )}

        {/* Perks Grid */}
        <div className="grid grid-cols-2 gap-3">
          {PERKS.map((perk) => (
            <div key={perk.title} className="card-premium p-3">
              <perk.icon className="w-5 h-5 text-primary mb-2" />
              <p className="text-xs font-semibold text-foreground mb-0.5">{perk.title}</p>
              <p className="text-[10px] text-muted-foreground leading-relaxed">{perk.desc}</p>
            </div>
          ))}
        </div>

        {/* Checkout - only show if not active */}
        {!isActive && (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Send className="w-4 h-4 text-primary" />
                  Pay $100 via Crypto
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 p-3 rounded-xl bg-muted/30 border border-border">
                  <code className="text-xs text-foreground break-all flex-1 font-mono">{ECO_WALLET_ADDRESS}</code>
                  <button onClick={copyAddress} className="shrink-0 p-2 rounded-lg hover:bg-muted transition-colors">
                    {copied ? <CheckCircle className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4 text-muted-foreground" />}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Send exactly $100 in BTC, ETH, USDC, or USDT to the address above.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6 space-y-3">
                <div className="space-y-2">
                  <Label>Transaction Hash</Label>
                  <Input
                    placeholder="Paste your transaction hash"
                    value={txHash}
                    onChange={(e) => setTxHash(e.target.value)}
                    className="font-mono text-xs"
                  />
                </div>
              </CardContent>
            </Card>

            <Button
              onClick={handleSubscribe}
              disabled={isSubmitting || isLoading}
              className="w-full h-12 text-base font-semibold bg-gradient-to-r from-yellow-500 to-primary text-white"
            >
              {isSubmitting ? "Activating..." : "Activate Boost — $100/month"}
            </Button>
          </>
        )}

        {/* Value comparison */}
        <Card className="border-primary/20">
          <CardContent className="pt-6">
            <h3 className="text-sm font-semibold text-foreground mb-3">Mining Comparison</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Base Mining (Free)</span>
                <span className="font-semibold">1 ECOIN/day</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-primary font-semibold">Boost Mining (Premium)</span>
                <span className="font-bold text-primary">2 ECOIN/day + streak bonus</span>
              </div>
              <div className="flex justify-between text-xs pt-2 border-t border-border">
                <span className="text-muted-foreground">Monthly Earnings (Base)</span>
                <span className="font-semibold">~30 ECOIN</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-primary font-semibold">Monthly Earnings (Boost)</span>
                <span className="font-bold text-primary">~75+ ECOIN</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default BoostSubscription;
