import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Shield } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import CryptoPaymentFlow from "@/components/checkout/CryptoPaymentFlow";

const ECOIN_RATE = 1.0;

const BuyEcoin = () => {
  const navigate = useNavigate();
  const [amountUsd, setAmountUsd] = useState("");
  const ecoinAmount = Number(amountUsd) * ECOIN_RATE;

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

        {/* Crypto Payment Flow - only show when amount is valid */}
        {Number(amountUsd) >= 10 && (
          <CryptoPaymentFlow
            paymentType="buy_ecoin"
            amountUsd={Number(amountUsd)}
            ecoinAmount={ecoinAmount}
            onSuccess={() => navigate("/wallet")}
          />
        )}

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
