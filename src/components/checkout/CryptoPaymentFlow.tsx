import { useState, useCallback, useEffect } from "react";
import { Copy, CheckCircle, Upload, Send, Info, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const WALLETS = [
  {
    currency: "Bitcoin",
    symbol: "BTC",
    network: "BTC",
    address: "bc1qwdnufq4zfp4evczq4h0x3zz6wfam8ehneu0a5s",
    color: "from-orange-500 to-amber-600",
  },
  {
    currency: "Ethereum",
    symbol: "ETH",
    network: "ETH (ERC-20)",
    address: "0x1BCf346f8f60224F41E931AA480b37b74B9672C9",
    color: "from-blue-500 to-indigo-600",
  },
  {
    currency: "Tether",
    symbol: "USDT",
    network: "TRC-20",
    address: "TXCNVZjHBdoyK935ypEtQgg9Vi4Vjjge75",
    color: "from-emerald-500 to-green-600",
  },
];

const CURRENCIES = ["BTC", "ETH", "USDT TRC20"] as const;

interface CryptoPaymentFlowProps {
  paymentType: "buy_ecoin" | "boost";
  amountUsd: number;
  ecoinAmount?: number;
  onSuccess?: () => void;
}

function QRCode({ value }: { value: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    import("qrcode").then((QR) => {
      QR.toDataURL(value, { width: 180, margin: 2, color: { dark: "#000000", light: "#ffffff" } })
        .then(setSrc)
        .catch(() => setError(true));
    }).catch(() => setError(true));
  }, [value]);

  if (error) return <div className="w-[180px] h-[180px] bg-muted rounded-xl flex items-center justify-center text-xs text-muted-foreground">QR unavailable</div>;
  if (!src) return <div className="w-[180px] h-[180px] bg-muted rounded-xl animate-pulse" />;
  return <img src={src} alt="QR Code" className="w-[180px] h-[180px] rounded-xl" />;
}

function WalletCard({ wallet }: { wallet: typeof WALLETS[0] }) {
  const [copied, setCopied] = useState(false);

  const copyAddress = useCallback(() => {
    navigator.clipboard.writeText(wallet.address);
    setCopied(true);
    toast.success(`${wallet.symbol} address copied!`);
    setTimeout(() => setCopied(false), 3000);
  }, [wallet]);

  return (
    <Card className="overflow-hidden">
      <div className={`h-1 bg-gradient-to-r ${wallet.color}`} />
      <CardContent className="pt-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-foreground">{wallet.currency}</p>
            <p className="text-[10px] text-muted-foreground">Network: {wallet.network}</p>
          </div>
          <span className="text-xs font-mono font-bold text-primary bg-primary/10 px-2 py-1 rounded-lg">{wallet.symbol}</span>
        </div>

        <div className="flex justify-center">
          <QRCode value={wallet.address} />
        </div>

        <div className="flex items-center gap-2 p-2.5 rounded-xl bg-muted/30 border border-border">
          <code className="text-[10px] text-foreground break-all flex-1 font-mono leading-relaxed">{wallet.address}</code>
        </div>

        <Button
          variant="outline"
          className="w-full gap-2"
          onClick={copyAddress}
        >
          {copied ? <CheckCircle className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
          {copied ? "Copied!" : "Copy Address"}
        </Button>
      </CardContent>
    </Card>
  );
}

export default function CryptoPaymentFlow({ paymentType, amountUsd, ecoinAmount = 0, onSuccess }: CryptoPaymentFlowProps) {
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [amountSent, setAmountSent] = useState(String(amountUsd));
  const [currency, setCurrency] = useState<string>("BTC");
  const [txHash, setTxHash] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image must be under 5MB");
        return;
      }
      setScreenshot(file);
    }
  };

  const handleSubmit = async () => {
    if (!screenshot) {
      toast.error("Please upload a payment screenshot");
      return;
    }
    if (!amountSent || Number(amountSent) <= 0) {
      toast.error("Please enter the amount sent");
      return;
    }

    setIsSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Please log in first");
        setIsSubmitting(false);
        return;
      }

      // Upload screenshot
      const ext = screenshot.name.split(".").pop() || "jpg";
      const filePath = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("payment-proofs")
        .upload(filePath, screenshot, { upsert: false });

      if (uploadError) throw uploadError;

      const screenshotUrl = `${user.id}/${Date.now()}.${ext}`;

      // Insert payment record
      const { error: insertError } = await supabase.from("manual_payments" as any).insert({
        user_id: user.id,
        amount: Number(amountSent),
        currency,
        tx_hash: txHash || null,
        notes: notes || null,
        screenshot_url: filePath,
        status: "pending",
        payment_type: paymentType,
        ecoin_amount: ecoinAmount,
      });

      if (insertError) throw insertError;

      setSubmitted(true);
      toast.success("Payment proof submitted successfully!");
      onSuccess?.();
    } catch (err: any) {
      console.error("Payment submission error:", err);
      toast.error(err.message || "Failed to submit payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <Card className="border-primary/20">
        <CardContent className="pt-6 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
            <CheckCircle className="w-8 h-8 text-primary" />
          </div>
          <h3 className="text-lg font-bold text-foreground">Payment Submitted!</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Your payment screenshot has been received. We will verify and{" "}
            {paymentType === "boost" ? "activate your Boost" : "credit your ECOIN"}{" "}
            within <span className="font-semibold text-foreground">24 hours</span>.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Wallet Addresses */}
      <div className="space-y-3">
        {WALLETS.map((w) => (
          <WalletCard key={w.symbol} wallet={w} />
        ))}
      </div>

      {/* Instructions */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-primary/5 border border-primary/15">
        <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <p className="text-xs text-foreground leading-relaxed">
          Send exactly <span className="font-bold text-primary">${amountUsd}</span> in BTC, ETH, or USDT to any address above.
          After sending, upload a screenshot of the transaction as proof below.
        </p>
      </div>

      {/* Upload & Details Form */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Upload className="w-4 h-4 text-primary" />
            Upload Payment Proof
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Screenshot Upload */}
          <div className="space-y-2">
            <Label>Payment Screenshot <span className="text-destructive">*</span></Label>
            <div className="relative">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div className={`flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed transition-colors ${screenshot ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}>
                {screenshot ? (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium text-foreground truncate max-w-[200px]">{screenshot.name}</span>
                  </div>
                ) : (
                  <div className="text-center">
                    <Upload className="w-6 h-6 text-muted-foreground mx-auto mb-1" />
                    <p className="text-xs text-muted-foreground">Tap to upload screenshot</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Amount Sent */}
          <div className="space-y-2">
            <Label>Amount Sent (USD) <span className="text-destructive">*</span></Label>
            <Input
              type="number"
              placeholder="Enter amount"
              value={amountSent}
              onChange={(e) => setAmountSent(e.target.value)}
              className="h-11"
            />
          </div>

          {/* Currency */}
          <div className="space-y-2">
            <Label>Currency Used</Label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="flex h-11 w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Tx Hash */}
          <div className="space-y-2">
            <Label>Transaction Hash <span className="text-muted-foreground text-xs">(optional)</span></Label>
            <Input
              placeholder="Paste transaction hash"
              value={txHash}
              onChange={(e) => setTxHash(e.target.value)}
              className="font-mono text-xs"
            />
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label>Notes <span className="text-muted-foreground text-xs">(optional)</span></Label>
            <Input
              placeholder="Any additional info"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Submit */}
      <Button
        onClick={handleSubmit}
        disabled={isSubmitting || !screenshot || !amountSent}
        className="w-full h-12 text-base font-semibold"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Submitting...
          </>
        ) : (
          <>
            <Send className="w-4 h-4 mr-2" />
            Submit Payment Proof
          </>
        )}
      </Button>
    </div>
  );
}
