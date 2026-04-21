import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Crown, Zap, Shield,
  Copy, CheckCircle, Upload, Loader2,
  ChevronDown, ChevronUp,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useBoostSubscription } from "@/hooks/useBoostSubscription";
import { supabase } from "@/integrations/supabase/client";
import { useAuthSession } from "@/hooks/useAuthSession";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const PRICE_USDT = 50;

const WALLETS = [
  {
    symbol: "USDT",
    network: "TRC-20 (Tron)",
    address: "TXCNVZjHBdoyK935ypEtQgg9Vi4Vjjge75",
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/25",
    recommended: true,
  },
  {
    symbol: "BTC",
    network: "Bitcoin",
    address: "bc1qwdnufq4zfp4evczq4h0x3zz6wfam8ehneu0a5s",
    color: "text-orange-400",
    bg: "bg-orange-500/10",
    border: "border-orange-500/25",
    recommended: false,
  },
  {
    symbol: "ETH",
    network: "ERC-20 (Ethereum)",
    address: "0x1BCf346f8f60224F41E931AA480b37b74B9672C9",
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    border: "border-blue-500/25",
    recommended: false,
  },
];

const PERKS = [
  { icon: "⚡", title: "2x Mining Speed", desc: "2 ECOIN/day instead of 1" },
  { icon: "🚫", title: "No Mining Ads", desc: "Mine without interruption" },
  { icon: "🛡️", title: "Monthly Streak Shield", desc: "1 free recovery per month" },
  { icon: "🏆", title: "Early Redemption Access", desc: "First in the marketplace" },
  { icon: "🔔", title: "Streak Alerts", desc: "Get notified before streak breaks" },
  { icon: "📊", title: "Mining Analytics", desc: "Full earnings history & stats" },
];

const WalletCard = ({ wallet }: { wallet: typeof WALLETS[0] }) => {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(wallet.address);
    setCopied(true);
    toast.success(`${wallet.symbol} address copied!`);
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <Card className={cn("border-2", wallet.border, wallet.bg)}>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className={cn("font-bold text-base", wallet.color)}>{wallet.symbol}</p>
            <p className="text-[11px] text-muted-foreground">{wallet.network}</p>
          </div>
          {wallet.recommended && (
            <span className="text-[9px] font-extrabold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              RECOMMENDED
            </span>
          )}
        </div>

        <div className="rounded-lg bg-background/60 border border-border/40 px-3 py-2.5">
          <p className="text-[11px] font-mono break-all text-foreground/90 leading-relaxed">
            {wallet.address}
          </p>
        </div>

        <button
          onClick={copy}
          className={cn(
            "w-full h-11 rounded-xl font-bold text-sm flex items-center justify-center gap-2",
            "active:scale-[0.98] transition-all touch-manipulation border-2",
            copied
              ? "bg-emerald-500 text-white border-emerald-500"
              : "bg-background border-border text-foreground"
          )}
        >
          {copied ? (
            <>
              <CheckCircle className="w-4 h-4" /> Copied!
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" /> Copy Address
            </>
          )}
        </button>
      </CardContent>
    </Card>
  );
};

const BoostSubscription = () => {
  const navigate = useNavigate();
  const { userId } = useAuthSession();
  const { isActive, daysRemaining, cancel } = useBoostSubscription();

  const [step, setStep] = useState<"info" | "pay" | "confirm">("info");
  const [selectedWallet, setSelectedWallet] = useState(WALLETS[0]);
  const [txHash, setTxHash] = useState("");
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showPerks, setShowPerks] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5MB");
      return;
    }
    setScreenshot(f);
  };

  const handleSubmit = async () => {
    if (!screenshot && !txHash) {
      toast.error("Please upload a screenshot or enter a TX hash");
      return;
    }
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
          amount: PRICE_USDT,
          currency: selectedWallet.symbol,
          tx_hash: txHash || null,
          screenshot_url: filePath,
          status: "pending",
          payment_type: "boost",
          notes: `Boost Premium - ${selectedWallet.network}`,
        });
      if (error) throw error;
      setSubmitted(true);
      toast.success("Payment submitted! Activated within 24h.");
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

  if (isActive) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="sticky top-0 z-30 bg-background/90 backdrop-blur-xl border-b border-border/50 safe-top">
          <div className="flex items-center justify-between px-4 h-14">
            <button
              onClick={() => navigate(-1)}
              className="p-2 -ml-2 rounded-xl hover:bg-muted/50 touch-manipulation"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-base font-bold text-foreground">Boost Premium</h1>
            <div className="w-9" />
          </div>
        </div>

        <div className="container-app py-6">
          <div className="rounded-3xl bg-gradient-to-br from-amber-500/15 to-yellow-500/5 border-2 border-amber-500/30 p-6 text-center space-y-4">
            <Crown className="w-14 h-14 mx-auto text-amber-500" fill="currentColor" />
            <h2 className="text-2xl font-extrabold text-foreground">Boost Active ⚡</h2>
            <p className="text-sm text-muted-foreground">
              {daysRemaining} days remaining
            </p>

            <div className="grid grid-cols-2 gap-2 pt-2">
              {[
                { label: "Mining Speed", value: "2x" },
                { label: "Mining Ads", value: "None" },
                { label: "Streak Shields", value: "1/mo" },
                { label: "Redemption", value: "Early" },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-xl bg-background/60 border border-border/40 p-3"
                >
                  <p className="text-base font-bold text-amber-500">{s.value}</p>
                  <p className="text-[11px] text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>

            <button
              onClick={handleCancel}
              className="w-full mt-4 py-3 rounded-xl border border-border bg-background text-sm font-semibold text-foreground active:scale-[0.98] touch-manipulation"
            >
              Cancel Auto-Renew
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-background/90 backdrop-blur-xl border-b border-border/50 safe-top">
        <div className="flex items-center justify-between px-4 h-14">
          <button
            onClick={() => (step === "info" ? navigate(-1) : setStep("info"))}
            className="p-2 -ml-2 rounded-xl hover:bg-muted/50 touch-manipulation"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-bold text-foreground">
            {step === "info"
              ? "Boost Premium"
              : step === "pay"
              ? "Send Payment"
              : "Confirm Payment"}
          </h1>
          <div className="w-9" />
        </div>
        {/* Step indicator */}
        <div className="flex items-center justify-center gap-1.5 pb-2">
          {["info", "pay", "confirm"].map((s) => (
            <div
              key={s}
              className={cn(
                "h-1 rounded-full transition-all",
                step === s ? "w-6 bg-amber-500" : "w-1.5 bg-muted-foreground/30"
              )}
            />
          ))}
        </div>
      </div>

      <div className="container-app py-5 space-y-4">
        {/* ── STEP 1: INFO ── */}
        {step === "info" && (
          <>
            {/* Hero price card */}
            <div className="relative rounded-3xl p-5 bg-gradient-to-br from-amber-500/15 via-yellow-500/10 to-amber-500/5 border-2 border-amber-500/30 overflow-hidden">
              <Crown
                className="absolute top-3 right-3 w-8 h-8 text-amber-500/30"
                fill="currentColor"
              />
              <div className="flex items-baseline gap-1 mb-1">
                <span className="text-5xl font-extrabold text-foreground tabular-nums">
                  $50
                </span>
                <span className="text-base font-semibold text-amber-500">USDT</span>
                <span className="text-sm text-muted-foreground">/mo</span>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Double your ECOIN. Mine without limits.
              </p>

              {/* Top 2 perks */}
              <div className="grid grid-cols-2 gap-2 mb-4">
                <div className="rounded-xl bg-background/60 border border-border/40 p-3">
                  <Zap className="w-4 h-4 text-amber-500 mb-1" fill="currentColor" />
                  <p className="text-xs font-bold text-foreground">2x Mining</p>
                  <p className="text-[10px] text-muted-foreground">2 ECOIN/day</p>
                </div>
                <div className="rounded-xl bg-background/60 border border-border/40 p-3">
                  <Shield className="w-4 h-4 text-amber-500 mb-1" />
                  <p className="text-xs font-bold text-foreground">Zero Ads</p>
                  <p className="text-[10px] text-muted-foreground">During mining</p>
                </div>
              </div>

              <button
                onClick={() => setStep("pay")}
                className="w-full py-4 rounded-2xl font-bold text-base bg-gradient-to-r from-amber-500 to-yellow-400 text-black active:scale-[0.98] transition-all touch-manipulation shadow-lg shadow-amber-500/25"
              >
                Activate Boost — $50 USDT/mo
              </button>
            </div>

            {/* Expandable perks */}
            <button
              onClick={() => setShowPerks(!showPerks)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-muted/30 border border-border/40 touch-manipulation active:scale-[0.98] transition-all"
            >
              <span className="text-sm font-semibold text-foreground">
                All premium perks
              </span>
              {showPerks ? (
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              )}
            </button>

            {showPerks && (
              <div className="space-y-2 animate-fade-in">
                {PERKS.map((p) => (
                  <div
                    key={p.title}
                    className="flex items-start gap-3 p-3 rounded-xl bg-muted/20 border border-border/30"
                  >
                    <span className="text-xl flex-shrink-0">{p.icon}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-foreground leading-tight">
                        {p.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {p.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Value comparison */}
            <Card className="border-border/40">
              <CardContent className="p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Mining Comparison
                </p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30">
                    <span className="text-sm text-foreground">Free tier</span>
                    <span className="font-mono font-bold text-sm text-foreground">
                      ~30 ECOIN/month
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-amber-500/10 border border-amber-500/25">
                    <span className="text-sm font-bold text-amber-500">
                      Boost Premium
                    </span>
                    <span className="font-mono font-extrabold text-sm text-amber-500">
                      ~60 ECOIN/month
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Boost users reach the 365-day redemption milestone with 2× more
                  ECOIN in their wallet.
                </p>
              </CardContent>
            </Card>
          </>
        )}

        {/* ── STEP 2: SELECT CRYPTO + COPY ADDRESS ── */}
        {step === "pay" && (
          <>
            <div className="space-y-1">
              <p className="text-sm font-bold text-foreground">
                1. Send exactly{" "}
                <span className="text-amber-500">$50 USDT</span> to one of these
                addresses
              </p>
              <p className="text-xs text-muted-foreground">
                Copy the address, send from your crypto wallet, then tap Continue.
              </p>
            </div>

            <div className="space-y-3">
              {WALLETS.map((w) => (
                <div
                  key={w.symbol}
                  onClick={() => setSelectedWallet(w)}
                  className={cn(
                    "cursor-pointer transition-all",
                    selectedWallet.symbol === w.symbol
                      ? "scale-[1.01]"
                      : "opacity-80"
                  )}
                >
                  <WalletCard wallet={w} />
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3">
              <p className="text-[11px] text-amber-600 dark:text-amber-400 leading-relaxed">
                ⚠️ Send the exact amount in one transaction. Partial payments
                cannot be processed. Your boost activates within 24 hours of
                payment confirmation.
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

        {/* ── STEP 3: UPLOAD PROOF ── */}
        {step === "confirm" && !submitted && (
          <>
            <div className="space-y-1">
              <p className="text-sm font-bold text-foreground">
                2. Confirm your payment
              </p>
              <p className="text-xs text-muted-foreground">
                Upload a screenshot of the transaction or paste the TX hash. We'll
                verify and activate your boost within 24 hours.
              </p>
            </div>

            {/* Screenshot upload */}
            <label className="block">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <div
                className={cn(
                  "rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer touch-manipulation transition-all active:scale-[0.99]",
                  screenshot
                    ? "border-emerald-500/40 bg-emerald-500/5"
                    : "border-border bg-muted/20 hover:border-primary/40"
                )}
              >
                {screenshot ? (
                  <div className="flex flex-col items-center gap-2">
                    <CheckCircle className="w-8 h-8 text-emerald-500" />
                    <p className="text-sm font-semibold text-foreground break-all">
                      {screenshot.name}
                    </p>
                  </div>
                ) : (
                  <>
                    <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm font-semibold text-foreground">
                      Upload payment screenshot
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Tap to choose from gallery
                    </p>
                  </>
                )}
              </div>
            </label>

            {/* OR divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-border" />
              <span className="text-[11px] font-semibold text-muted-foreground">
                OR
              </span>
              <div className="flex-1 h-px bg-border" />
            </div>

            {/* TX Hash input */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Transaction Hash
              </label>
              <input
                type="text"
                value={txHash}
                onChange={(e) => setTxHash(e.target.value)}
                placeholder="0x... or TRC-20 hash"
                className="w-full h-12 px-4 rounded-xl border border-border bg-muted/30 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <button
              onClick={handleSubmit}
              disabled={submitting}
              className={cn(
                "w-full py-4 rounded-2xl font-bold text-base flex items-center justify-center gap-2",
                "active:scale-[0.98] transition-all touch-manipulation",
                "bg-primary text-primary-foreground",
                submitting && "opacity-60"
              )}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
                </>
              ) : (
                "Submit Payment Proof"
              )}
            </button>
          </>
        )}

        {/* ── SUBMITTED SUCCESS ── */}
        {submitted && (
          <div className="text-center space-y-4 py-6 animate-fade-in">
            <div className="w-20 h-20 mx-auto rounded-full bg-emerald-500/15 border-2 border-emerald-500/30 flex items-center justify-center">
              <CheckCircle className="w-10 h-10 text-emerald-500" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-extrabold text-foreground">
                Payment Received! 🎉
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-sm mx-auto">
                Your proof has been submitted. We'll verify and activate your
                Boost Premium within
                <span className="font-bold text-foreground"> 24 hours</span>.
                You'll receive a push notification when it's active.
              </p>
            </div>
            <button
              onClick={() => navigate("/home")}
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-bold active:scale-[0.98] touch-manipulation"
            >
              Back to Mining
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BoostSubscription;
