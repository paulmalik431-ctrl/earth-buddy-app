import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Copy, CheckCircle, ExternalLink, Shield, Smartphone, Send, CreditCard, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const ECO_WALLET_ADDRESS = "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18";
const ECOIN_RATE = 1.0; // 1 USD = 1 ECOIN

const BuyEcoin = () => {
  const navigate = useNavigate();
  const [amountUsd, setAmountUsd] = useState("");
  const [txHash, setTxHash] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const ecoinAmount = Number(amountUsd) * ECOIN_RATE;

  const copyAddress = () => {
    navigator.clipboard.writeText(ECO_WALLET_ADDRESS);
    setCopied(true);
    toast.success("Wallet address copied!");
    setTimeout(() => setCopied(false), 3000);
  };

  const handleSubmit = async () => {
    if (!amountUsd || Number(amountUsd) < 10) {
      toast.error("Minimum purchase is $10");
      return;
    }
    setIsSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate("/auth"); return; }
      const { error } = await supabase.from("ecoin_purchases" as any).insert({
        user_id: user.id,
        amount_usd: Number(amountUsd),
        ecoin_amount: ecoinAmount,
        payment_method: "crypto",
        wallet_address: ECO_WALLET_ADDRESS,
        tx_hash: txHash || null,
        status: "pending",
      });
      if (error) throw error;
      setSubmitted(true);
      toast.success("Purchase submitted for verification!");
    } catch (e) {
      toast.error("Failed to submit purchase");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-5">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
            <CheckCircle className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Purchase Submitted!</h1>
          <p className="text-muted-foreground">
            Your purchase of <span className="font-bold text-primary">{ecoinAmount.toFixed(2)} ECOIN</span> is being verified. 
            You'll receive your ECOIN within 24 hours once the transaction is confirmed.
          </p>
          <Button onClick={() => navigate("/wallet")} className="w-full">
            Back to Wallet
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-8">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/90 backdrop-blur-xl border-b border-border/50 px-5 py-4 safe-top">
        <div className="max-w-md mx-auto flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-xl hover:bg-muted/50 transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-xl font-bold text-foreground">Buy ECOIN</h1>
        </div>
      </div>

      <div className="max-w-md mx-auto px-5 py-5 space-y-5">
        {/* Amount input */}
        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="space-y-2">
              <Label>Amount (USD)</Label>
              <Input
                type="number"
                placeholder="Enter amount (min $10, max $1,000,000)"
                value={amountUsd}
                onChange={(e) => setAmountUsd(e.target.value)}
                min="10"
                max="1000000"
                className="text-lg h-12"
              />
            </div>

            {/* Quick amount buttons */}
            <div className="grid grid-cols-4 gap-2">
              {[100, 1000, 10000, 100000].map((amt) => (
                <Button
                  key={amt}
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  onClick={() => setAmountUsd(String(amt))}
                >
                  ${amt >= 1000 ? `${amt / 1000}K` : amt}
                </Button>
              ))}
            </div>

            {Number(amountUsd) > 0 && (
              <div className="rounded-xl bg-primary/5 border border-primary/15 p-4 text-center space-y-2">
                <p className="text-xs text-muted-foreground mb-1">You'll receive</p>
                <p className="text-3xl font-bold text-primary font-mono">{ecoinAmount.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">ECOIN</p>

                {/* Mining equivalence calculator */}
                <div className="pt-2 border-t border-border/50 space-y-1 text-left">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Equivalent to:</p>
                  <p className="text-xs text-foreground">
                    ⛏️ <span className="font-semibold">{(ecoinAmount / 1).toFixed(1)} days</span> of base mining ({(ecoinAmount / 365).toFixed(1)} years)
                  </p>
                  <p className="text-xs text-foreground">
                    🚀 <span className="font-semibold">{(ecoinAmount / 2).toFixed(1)} days</span> of boosted mining ({(ecoinAmount / 730).toFixed(1)} years)
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Wallet address */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Send className="w-4 h-4 text-primary" />
              Send Crypto to This Address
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
              Send BTC, ETH, USDC, or USDT to the address above. Your ECOIN will be credited after verification.
            </p>
          </CardContent>
        </Card>

        {/* Transaction hash (optional) */}
        <Card>
          <CardContent className="pt-6 space-y-3">
            <div className="space-y-2">
              <Label>Transaction Hash (Optional)</Label>
              <Input
                placeholder="Paste your transaction hash"
                value={txHash}
                onChange={(e) => setTxHash(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Adding the transaction hash speeds up verification.
            </p>
          </CardContent>
        </Card>

        {/* Submit */}
        <Button
          onClick={handleSubmit}
          disabled={isSubmitting || !amountUsd || Number(amountUsd) < 10}
          className="w-full h-12 text-base font-semibold"
        >
          {isSubmitting ? "Submitting..." : `Buy ${ecoinAmount > 0 ? ecoinAmount.toFixed(2) : ""} ECOIN`}
        </Button>

        {/* Trust Wallet Guide */}
        <Card className="border-primary/20 bg-primary/[0.02]">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-primary" />
              New to Crypto? Here's How to Buy & Send
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { step: 1, icon: Smartphone, title: "Download Trust Wallet", desc: "Visit trustwallet.com and download the app. Create a wallet and save your recovery phrase securely." },
              { step: 2, icon: CreditCard, title: "Buy Crypto", desc: "Open Trust Wallet, tap 'Buy', and purchase BTC, ETH, USDC, or USDT using your debit/credit card. Minimum $10." },
              { step: 3, icon: Send, title: "Send to Eco App", desc: "Tap 'Send', paste the Eco App wallet address above, enter the exact amount, and confirm the transfer." },
              { step: 4, icon: Upload, title: "Submit & Verify", desc: "After sending, paste your transaction hash above and submit. Your ECOIN will be credited within 24 hours." },
            ].map((s) => (
              <div key={s.step} className="flex gap-3">
                <div className="shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-xs font-bold text-primary">{s.step}</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{s.title}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">{s.desc}</p>
                </div>
              </div>
            ))}
            <a
              href="https://trustwallet.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-muted/50 text-sm font-medium text-foreground hover:bg-muted transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              Visit Trust Wallet
            </a>
          </CardContent>
        </Card>

        {/* Security note */}
        <div className="flex items-start gap-3 p-4 rounded-xl bg-muted/20">
          <Shield className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-foreground">Secure & Verified</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              All purchases are verified by our team. Your ECOIN is securely stored in your wallet. 
              Every purchase contributes to carbon offsetting initiatives.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BuyEcoin;
