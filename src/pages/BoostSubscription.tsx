import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Crown, Zap, Shield, Trophy, Gem,
  Copy, CheckCircle, Upload, Loader2,
  Users, BarChart3, MessageCircle, Sparkles, Check,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  useBoostSubscription, BoostTier, TIER_PRICE,
} from "@/hooks/useBoostSubscription";
import { supabase } from "@/integrations/supabase/client";
import { useAuthSession } from "@/hooks/useAuthSession";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// ─── PLAN DEFINITIONS ──────────────────────────────────────────
type Theme = {
  ring: string; bg: string; border: string; text: string;
  badgeBg: string; ctaBg: string; ctaText: string; glow: string;
};
const THEMES: Record<BoostTier, Theme> = {
  boost: {
    ring: "ring-primary",
    bg: "bg-primary/5",
    border: "border-primary/30",
    text: "text-primary",
    badgeBg: "bg-primary/15",
    ctaBg: "bg-primary",
    ctaText: "text-primary-foreground",
    glow: "shadow-[0_0_40px_-10px_hsl(var(--primary)/0.4)]",
  },
  pro: {
    ring: "ring-blue-500",
    bg: "bg-blue-500/5",
    border: "border-blue-500/30",
    text: "text-blue-400",
    badgeBg: "bg-blue-500/15",
    ctaBg: "bg-gradient-to-r from-blue-500 to-indigo-500",
    ctaText: "text-white",
    glow: "shadow-[0_0_40px_-10px_hsl(217,91%,60%/0.5)]",
  },
  elite: {
    ring: "ring-amber-400",
    bg: "bg-amber-500/5",
    border: "border-amber-500/30",
    text: "text-amber-400",
    badgeBg: "bg-amber-500/15",
    ctaBg: "bg-gradient-to-r from-amber-500 to-yellow-400",
    ctaText: "text-black",
    glow: "shadow-[0_0_40px_-10px_hsl(45,93%,58%/0.5)]",
  },
};

interface PlanDef {
  tier: BoostTier;
  name: string;
  badgeEmoji: string;
  badgeIcon: any;
  multiplier: string;
  multiplierLabel: string;
  tagline: string;
  highlight?: "popular" | "best-value";
  perks: { icon: any; label: string }[];
}

const PLANS: PlanDef[] = [
  {
    tier: "boost",
    name: "Boost",
    badgeEmoji: "⚡",
    badgeIcon: Zap,
    multiplier: "2x",
    multiplierLabel: "2 ECOIN/day",
    tagline: "For daily earners ready to go serious",
    perks: [
      { icon: Zap, label: "2x earning speed" },
      { icon: Shield, label: "No earning ads" },
      { icon: CheckCircle, label: "1 streak shield/month" },
      { icon: Trophy, label: "Early redemption access" },
    ],
  },
  {
    tier: "pro",
    name: "Pro",
    badgeEmoji: "💎",
    badgeIcon: Gem,
    multiplier: "3x",
    multiplierLabel: "3 ECOIN/day",
    tagline: "For earners building a team — earn while they earn",
    highlight: "popular",
    perks: [
      { icon: Zap, label: "3x earning speed" },
      { icon: Shield, label: "No ads anywhere" },
      { icon: Users, label: "+5% team earning bonus" },
      { icon: BarChart3, label: "2x referral earnings" },
    ],
  },
  {
    tier: "elite",
    name: "Elite",
    badgeEmoji: "👑",
    badgeIcon: Crown,
    multiplier: "5x",
    multiplierLabel: "5 ECOIN/day",
    tagline: "For earners who never want to lose a streak again",
    highlight: "best-value",
    perks: [
      { icon: Zap, label: "5x earning speed" },
      { icon: Sparkles, label: "Auto streak recovery" },
      { icon: Users, label: "+10% team bonus · 3x referrals" },
      { icon: MessageCircle, label: "VIP WhatsApp support" },
    ],
  },
];

const COMPARISON: { label: string; values: Record<BoostTier, string> }[] = [
  { label: "Earning speed",     values: { boost: "2x",     pro: "3x",     elite: "5x" } },
  { label: "Daily ECOIN",       values: { boost: "2",      pro: "3",      elite: "5" } },
  { label: "Ads removed",       values: { boost: "Earning", pro: "All",   elite: "All" } },
  { label: "Streak shields",    values: { boost: "1/mo",   pro: "2/mo",   elite: "Auto" } },
  { label: "Referral earnings", values: { boost: "1x",     pro: "2x",     elite: "3x" } },
  { label: "Team bonus",        values: { boost: "—",      pro: "+5%",    elite: "+10%" } },
  { label: "Leaderboard badge", values: { boost: "⚡",     pro: "💎",     elite: "👑" } },
];

const WALLETS = [
  { symbol: "USDT", network: "TRC-20 (Tron)",
    address: "TXCNVZjHBdoyK935ypEtQgg9Vi4Vjjge75",
    color: "text-emerald-400", bg: "bg-emerald-500/10",
    border: "border-emerald-500/25", recommended: true },
  { symbol: "BTC", network: "Bitcoin",
    address: "bc1qwdnufq4zfp4evczq4h0x3zz6wfam8ehneu0a5s",
    color: "text-orange-400", bg: "bg-orange-500/10",
    border: "border-orange-500/25", recommended: false },
  { symbol: "ETH", network: "ERC-20 (Ethereum)",
    address: "0x1BCf346f8f60224F41E931AA480b37b74B9672C9",
    color: "text-blue-400", bg: "bg-blue-500/10",
    border: "border-blue-500/25", recommended: false },
];

const WalletCard = ({ wallet, selected, onSelect }: {
  wallet: typeof WALLETS[0]; selected: boolean; onSelect: () => void;
}) => {
  const [copied, setCopied] = useState(false);
  const copy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(wallet.address);
    setCopied(true);
    toast.success(`${wallet.symbol} address copied!`);
    setTimeout(() => setCopied(false), 3000);
  };
  return (
    <div
      onClick={onSelect}
      className={cn(
        "rounded-2xl border p-4 transition-all cursor-pointer touch-manipulation",
        wallet.bg, wallet.border,
        selected ? "ring-2 ring-offset-2 ring-offset-background ring-primary scale-[1.01]" : "opacity-80",
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className={cn("text-base font-bold", wallet.color)}>{wallet.symbol}</div>
          <div className="text-[11px] text-muted-foreground font-medium">{wallet.network}</div>
        </div>
        {wallet.recommended && (
          <span className="text-[9px] font-bold tracking-wider uppercase text-primary bg-primary/15 px-2 py-1 rounded-full">
            Recommended
          </span>
        )}
      </div>
      <div className="rounded-lg bg-background/60 px-3 py-2 mb-2 border border-border/40">
        <p className="text-[11px] font-mono text-foreground break-all">{wallet.address}</p>
      </div>
      <button
        onClick={copy}
        className="w-full flex items-center justify-center gap-1.5 h-9 rounded-lg bg-muted/60 hover:bg-muted text-foreground text-xs font-semibold touch-manipulation active:scale-[0.97] transition-all"
      >
        {copied
          ? <><CheckCircle className="w-3.5 h-3.5" /> Copied!</>
          : <><Copy className="w-3.5 h-3.5" /> Copy Address</>}
      </button>
    </div>
  );
};

const PlanCard = ({ plan, selected, onSelect }: {
  plan: PlanDef; selected: boolean; onSelect: () => void;
}) => {
  const t = THEMES[plan.tier];
  return (
    <button
      onClick={onSelect}
      className={cn(
        "relative w-full text-left rounded-3xl border p-5 transition-all touch-manipulation active:scale-[0.99]",
        t.bg, t.border,
        selected ? `ring-2 ring-offset-2 ring-offset-background ${t.ring} ${t.glow}` : "opacity-90",
      )}
    >
      {plan.highlight && (
        <span className={cn(
          "absolute -top-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase whitespace-nowrap",
          plan.highlight === "popular" ? "bg-blue-500 text-white" : "bg-amber-400 text-black",
        )}>
          {plan.highlight === "popular" ? "Most Popular" : "Best Value"}
        </span>
      )}

      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{plan.badgeEmoji}</span>
          <div>
            <div className="text-lg font-bold text-foreground leading-none">{plan.name}</div>
            <div className="text-[11px] text-muted-foreground mt-1">{plan.tagline}</div>
          </div>
        </div>
        {selected && (
          <div className={cn("w-6 h-6 rounded-full flex items-center justify-center", t.badgeBg)}>
            <Check className={cn("w-4 h-4", t.text)} strokeWidth={3} />
          </div>
        )}
      </div>

      <div className="flex items-baseline gap-1.5 mb-1">
        <span className="text-2xl font-bold text-foreground">${TIER_PRICE[plan.tier]}</span>
        <span className="text-xs text-muted-foreground font-medium">USDT/mo</span>
        <span className={cn("ml-auto text-4xl font-bold tabular-nums", t.text)}>{plan.multiplier}</span>
      </div>
      <div className="text-[11px] text-muted-foreground mb-3">{plan.multiplierLabel}</div>

      <div className="space-y-2">
        {plan.perks.map((p, i) => {
          const Icon = p.icon;
          return (
            <div key={i} className="flex items-center gap-2">
              <div className={cn("w-6 h-6 rounded-md flex items-center justify-center", t.badgeBg)}>
                <Icon className={cn("w-3.5 h-3.5", t.text)} />
              </div>
              <span className="text-xs text-foreground font-medium">{p.label}</span>
            </div>
          );
        })}
      </div>
    </button>
  );
};

const BoostSubscription = () => {
  const navigate = useNavigate();
  const { userId } = useAuthSession();
  const { isActive, daysRemaining, cancel, tier: activeTier } = useBoostSubscription();

  const [selectedTier, setSelectedTier] = useState<BoostTier>("pro");
  const [step, setStep] = useState<"info" | "pay" | "confirm">("info");
  const [selectedWallet, setSelectedWallet] = useState(WALLETS[0]);
  const [txHash, setTxHash] = useState("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const selectedPlan = PLANS.find(p => p.tier === selectedTier)!;
  const price = TIER_PRICE[selectedTier];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { toast.error("Image must be under 5MB"); return; }
    setScreenshot(f);
  };

  const handleSubmit = async () => {
    if (!screenshot && !txHash) { toast.error("Please upload a screenshot or enter a TX hash"); return; }
    if (!userId) return;
    setSubmitting(true);
    try {
      let filePath: string | null = null;
      if (screenshot) {
        const ext = screenshot.name.split(".").pop() || "jpg";
        filePath = `${userId}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("payment-proofs")
          .upload(filePath, screenshot, { upsert: false });
        if (upErr) throw upErr;
      }
      const { error } = await supabase
        .from("manual_payments" as any)
        .insert({
          user_id: userId,
          amount: price,
          currency: selectedWallet.symbol,
          tx_hash: txHash || null,
          screenshot_url: filePath,
          status: "pending",
          payment_type: "boost",
          notes: `${selectedPlan.name} Plan ($${price}) — ${selectedWallet.network}`,
        });
      if (error) throw error;
      setSubmitted(true);
      toast.success(`${selectedPlan.name} payment submitted! Activated within 24h.`);
    } catch (e: any) {
      toast.error(e.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    const ok = await cancel();
    if (ok) toast.success("Auto-renew disabled.");
    else toast.error("Failed. Try again.");
  };

  // ─── ACTIVE SUBSCRIPTION VIEW ──────────────────────────────────
  if (isActive && activeTier !== 'free') {
    const plan = PLANS.find(p => p.tier === activeTier)!;
    const t = THEMES[plan.tier];
    const canUpgrade = activeTier !== 'elite';
    return (
      <div className="min-h-screen bg-background">
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-xl border-b border-border/40">
          <div className="flex items-center gap-3 px-4 py-3 max-w-md mx-auto">
            <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-xl hover:bg-muted/50 touch-manipulation">
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <h1 className="text-base font-bold text-foreground">{plan.name} Active</h1>
          </div>
        </div>
        <div className="max-w-md mx-auto p-4 space-y-4">
          <div className={cn("relative rounded-3xl border p-6 text-center", t.bg, t.border, t.glow)}>
            <span className="text-5xl block mb-3">{plan.badgeEmoji}</span>
            <h2 className="text-2xl font-bold text-foreground">{plan.name} Active</h2>
            <p className={cn("text-sm font-semibold mt-1", t.text)}>{daysRemaining} days remaining</p>
            <div className="grid grid-cols-2 gap-2 mt-5">
              {plan.perks.map((p, i) => {
                const Icon = p.icon;
                return (
                  <div key={i} className="rounded-xl bg-background/60 border border-border/40 p-3 text-left">
                    <Icon className={cn("w-4 h-4 mb-1", t.text)} />
                    <p className="text-[11px] font-semibold text-foreground leading-tight">{p.label}</p>
                  </div>
                );
              })}
            </div>
          </div>
          {canUpgrade && (
            <button
              onClick={() => {
                setSelectedTier(activeTier === 'boost' ? 'pro' : 'elite');
                setStep('info');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="w-full py-4 rounded-2xl font-bold text-base bg-gradient-to-r from-amber-500 to-yellow-400 text-black active:scale-[0.98] transition-all touch-manipulation shadow-lg shadow-amber-500/25"
            >
              ⬆ Upgrade Plan
            </button>
          )}
          <button onClick={handleCancel} className="w-full py-3 rounded-2xl font-semibold text-sm bg-muted/50 border border-border/50 text-muted-foreground active:scale-[0.98] touch-manipulation">
            Cancel Auto-Renew
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-28">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-xl border-b border-border/40">
        <div className="flex items-center gap-3 px-4 py-3 max-w-md mx-auto">
          <button
            onClick={() => step === "info" ? navigate(-1) : setStep(step === "confirm" ? "pay" : "info")}
            className="p-2 -ml-2 rounded-xl hover:bg-muted/50 touch-manipulation"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-base font-bold text-foreground">
            {step === "info" ? "Choose Your Plan" : step === "pay" ? "Send Payment" : "Confirm Payment"}
          </h1>
        </div>
        <div className="flex gap-1 px-4 pb-3 max-w-md mx-auto">
          {["info", "pay", "confirm"].map((s, i) => (
            <div key={s} className={cn(
              "flex-1 h-1 rounded-full transition-all",
              ["info", "pay", "confirm"].indexOf(step) >= i ? "bg-primary" : "bg-muted",
            )} />
          ))}
        </div>
      </div>

      <div className="max-w-md mx-auto p-4 space-y-4">
        {step === "info" && !submitted && (
          <>
            <div className="text-center pt-3 pb-1">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground font-semibold">Premium Plans</p>
              <h2 className="text-xl font-bold text-foreground mt-1">Earn faster. Earn more.</h2>
              <p className="text-xs text-muted-foreground mt-1">Cancel anytime. No hidden fees.</p>
            </div>

            <div className="space-y-4 pt-2">
              {PLANS.map(plan => (
                <PlanCard key={plan.tier} plan={plan}
                  selected={selectedTier === plan.tier}
                  onSelect={() => setSelectedTier(plan.tier)} />
              ))}
            </div>

            <Card className="rounded-2xl border-border/40 bg-card/50 mt-4">
              <CardContent className="p-4">
                <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-semibold mb-3 text-center">
                  Full Comparison
                </p>
                <div className="space-y-2">
                  <div className="grid grid-cols-4 gap-2 pb-2 border-b border-border/30">
                    <div />
                    <div className="text-[10px] font-bold text-primary text-center">Boost</div>
                    <div className="text-[10px] font-bold text-blue-400 text-center">Pro</div>
                    <div className="text-[10px] font-bold text-amber-400 text-center">Elite</div>
                  </div>
                  {COMPARISON.map(row => (
                    <div key={row.label} className="grid grid-cols-4 gap-2 items-center">
                      <div className="text-[11px] text-muted-foreground font-medium">{row.label}</div>
                      <div className="text-[11px] text-foreground font-semibold text-center tabular-nums">{row.values.boost}</div>
                      <div className="text-[11px] text-foreground font-semibold text-center tabular-nums">{row.values.pro}</div>
                      <div className="text-[11px] text-foreground font-semibold text-center tabular-nums">{row.values.elite}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {(selectedTier === 'pro' || selectedTier === 'elite') && (
              <div className="rounded-2xl bg-muted/30 border border-border/40 p-4 space-y-3">
                <div className="flex gap-2">
                  <Users className="w-4 h-4 text-foreground flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-foreground mb-0.5">Team Bonus</p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      You earn a % of what your referrals earn every day, automatically added to your balance. The more active your team, the more you earn doing nothing.
                    </p>
                  </div>
                </div>
                {selectedTier === 'elite' && (
                  <div className="flex gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-foreground mb-0.5">Auto Streak Recovery</p>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        Miss a day? We automatically recover your streak once per month — no ad, no ECOIN spent. Your progress is protected.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {step === "pay" && (
          <>
            <div className="rounded-2xl bg-muted/30 border border-border/40 p-4">
              <p className="text-xs text-muted-foreground mb-1">You're activating</p>
              <div className="flex items-center justify-between">
                <p className="text-base font-bold text-foreground">{selectedPlan.badgeEmoji} {selectedPlan.name} Plan</p>
                <p className="text-base font-bold text-foreground tabular-nums">${price} USDT/mo</p>
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                1. Send exactly <span className="text-primary">${price} USDT</span> to one of these addresses
              </p>
              <p className="text-xs text-muted-foreground mt-1">Copy the address, send from your crypto wallet, then tap Continue.</p>
            </div>
            <div className="space-y-3">
              {WALLETS.map(w => (
                <WalletCard key={w.symbol} wallet={w}
                  selected={selectedWallet.symbol === w.symbol}
                  onSelect={() => setSelectedWallet(w)} />
              ))}
            </div>
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3">
              <p className="text-[11px] text-amber-500 leading-relaxed">
                ⚠️ Send the exact amount in one transaction. Partial payments cannot be processed. Your plan activates within 24 hours of payment confirmation.
              </p>
            </div>
            <button
              onClick={() => setStep("confirm")}
              className="w-full py-4 rounded-2xl font-bold text-base bg-primary text-primary-foreground active:scale-[0.98] transition-all touch-manipulation"
            >
              I've Sent the Payment →
            </button>
          </>
        )}

        {step === "confirm" && !submitted && (
          <>
            <div>
              <p className="text-sm font-semibold text-foreground">2. Confirm your payment</p>
              <p className="text-xs text-muted-foreground mt-1">
                Upload a screenshot of the transaction or paste the TX hash. We'll verify and activate your plan within 24 hours.
              </p>
            </div>
            <label className="block rounded-2xl border-2 border-dashed border-border/50 bg-muted/20 hover:bg-muted/30 cursor-pointer touch-manipulation transition-all p-6 text-center">
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              {screenshot ? (
                <div className="flex flex-col items-center gap-2">
                  <CheckCircle className="w-8 h-8 text-primary" />
                  <p className="text-sm font-semibold text-foreground truncate max-w-full">{screenshot.name}</p>
                </div>
              ) : (
                <>
                  <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm font-semibold text-foreground">Upload payment screenshot</p>
                  <p className="text-xs text-muted-foreground mt-1">Tap to choose from gallery</p>
                </>
              )}
            </label>
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-border/40" />
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">OR</span>
              <div className="flex-1 h-px bg-border/40" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">Transaction Hash</label>
              <input type="text" value={txHash} onChange={e => setTxHash(e.target.value)}
                placeholder="0x... or transaction ID"
                className="w-full h-12 px-4 rounded-xl border border-border bg-muted/30 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>
            <button
              onClick={handleSubmit} disabled={submitting}
              className="w-full py-4 rounded-2xl font-bold text-base bg-primary text-primary-foreground active:scale-[0.98] transition-all touch-manipulation disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {submitting
                ? <><Loader2 className="w-5 h-5 animate-spin" /> Submitting...</>
                : "Submit Payment Proof"}
            </button>
          </>
        )}

        {submitted && (
          <div className="text-center pt-12 space-y-4">
            <div className="w-20 h-20 mx-auto rounded-full bg-primary/15 flex items-center justify-center">
              <CheckCircle className="w-10 h-10 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground">Payment Received! 🎉</h2>
              <p className="text-sm text-muted-foreground mt-2 max-w-xs mx-auto leading-relaxed">
                Your proof has been submitted. We'll verify and activate your{" "}
                <span className="font-bold text-foreground">{selectedPlan.name}</span> plan within{" "}
                <span className="text-primary font-bold">24 hours</span>.
                You'll receive a push notification when it's active.
              </p>
            </div>
            <button onClick={() => navigate("/home")}
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold active:scale-[0.98] touch-manipulation">
              Back to Earning
            </button>
          </div>
        )}
      </div>

      {step === "info" && !submitted && (
        <div className="fixed bottom-0 inset-x-0 bg-background/95 backdrop-blur-xl border-t border-border/40 z-20">
          <div className="max-w-md mx-auto p-4">
            <button
              onClick={() => setStep("pay")}
              className={cn(
                "w-full py-4 rounded-2xl font-bold text-base touch-manipulation active:scale-[0.98] transition-all shadow-lg",
                THEMES[selectedTier].ctaBg, THEMES[selectedTier].ctaText,
              )}
            >
              Activate {selectedPlan.name} — ${price} USDT/mo
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default BoostSubscription;
