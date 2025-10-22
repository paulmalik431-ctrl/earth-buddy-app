import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Check, Zap } from "lucide-react";
import { useState } from "react";

interface SpeedTierModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentRate: number;
}

const tiers = [
  {
    name: "Basic",
    multiplier: 1.0,
    price: "Free",
    features: ["Standard mining rate", "Daily rewards", "Basic support"],
  },
  {
    name: "Silver",
    multiplier: 1.5,
    price: "$9.99/mo",
    features: ["1.5x mining speed", "Priority rewards", "Email support", "Exclusive badges"],
  },
  {
    name: "Gold",
    multiplier: 2.0,
    price: "$19.99/mo",
    features: ["2x mining speed", "Double rewards", "Priority support", "Gold badge", "Early features"],
  },
  {
    name: "Diamond",
    multiplier: 3.0,
    price: "$49.99/mo",
    features: ["3x mining speed", "Triple rewards", "VIP support", "Diamond badge", "Exclusive perks", "Custom rate"],
  },
];

export const SpeedTierModal = ({ open, onOpenChange, currentRate }: SpeedTierModalProps) => {
  const [selectedTier, setSelectedTier] = useState(0);
  
  const baseRate = 0.011415525;
  const effectiveRate = baseRate * tiers[selectedTier].multiplier;
  const dailyEco = effectiveRate * 24;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Zap className="w-6 h-6 text-primary" />
            Increase Mining Speed
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {/* Current Stats */}
          <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
            <div className="text-sm text-muted-foreground mb-1">Selected Tier Stats</div>
            <div className="flex justify-between items-center">
              <div>
                <div className="text-lg font-bold text-primary">{effectiveRate.toFixed(6)} ECO/hour</div>
                <div className="text-sm text-muted-foreground">Effective mining rate</div>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold text-primary">{dailyEco.toFixed(4)} ECO/day</div>
                <div className="text-sm text-muted-foreground">Daily estimate</div>
              </div>
            </div>
          </div>

          {/* Tier Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tiers.map((tier, index) => (
              <button
                key={tier.name}
                onClick={() => setSelectedTier(index)}
                className={`
                  relative p-4 rounded-xl text-left transition-all duration-300
                  ${selectedTier === index 
                    ? 'bg-primary/20 border-2 border-primary shadow-lg scale-105 eco-glow' 
                    : 'bg-card border border-border hover:border-primary/50 hover:scale-102'
                  }
                `}
              >
                {selectedTier === index && (
                  <div className="absolute -top-2 -right-2 w-8 h-8 bg-primary rounded-full flex items-center justify-center shadow-lg">
                    <Check className="w-5 h-5 text-white" />
                  </div>
                )}
                
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-lg font-bold text-foreground">{tier.name}</h3>
                    <div className="text-2xl font-bold text-primary">{tier.multiplier}x</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-semibold text-foreground">{tier.price}</div>
                  </div>
                </div>

                <ul className="space-y-2">
                  {tier.features.map((feature, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 text-primary flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </button>
            ))}
          </div>

          {/* Action Button */}
          <Button 
            className="w-full relative overflow-hidden group" 
            size="lg"
            disabled={selectedTier === 0}
          >
            <div className="absolute inset-0 eco-shimmer opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="relative z-10">
              {selectedTier === 0 ? 'Current Plan' : `Upgrade to ${tiers[selectedTier].name}`}
            </span>
          </Button>

          <p className="text-xs text-center text-muted-foreground">
            Upgrade anytime. Cancel anytime. No hidden fees.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};
