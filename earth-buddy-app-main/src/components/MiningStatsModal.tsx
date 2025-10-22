import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Zap, Clock, TrendingUp, Flame } from "lucide-react";
import { useMining } from "@/contexts/MiningContext";
import { motion } from "framer-motion";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MiningHistoryTab } from "./MiningHistoryTab";

interface MiningStatsModalProps {
  open: boolean;
  onClose: () => void;
  onUpgrade: () => void;
}

export const MiningStatsModal = ({ open, onClose, onUpgrade }: MiningStatsModalProps) => {
  const [activeTab, setActiveTab] = useState("current");
  const {
    isMining,
    timeRemaining,
    liveEarnings,
    miningRate,
    formatTimeRemaining,
    getProgress,
  } = useMining();

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto bg-card/95 backdrop-blur-xl border-primary/30 shadow-[0_0_40px_rgba(0,255,156,0.2)] rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center bg-gradient-to-r from-primary to-primary-bright bg-clip-text text-transparent">
            Mining Dashboard
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4 bg-muted/30 p-1 rounded-xl">
            <TabsTrigger 
              value="current" 
              className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary data-[state=active]:shadow-[0_0_10px_rgba(0,255,156,0.3)] transition-all"
            >
              Current Session
            </TabsTrigger>
            <TabsTrigger 
              value="history"
              className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary data-[state=active]:shadow-[0_0_10px_rgba(0,255,156,0.3)] transition-all"
            >
              Mining History
            </TabsTrigger>
          </TabsList>

          <TabsContent value="current" className="mt-0">
            {renderCurrentSession()}
          </TabsContent>

          <TabsContent value="history" className="mt-0">
            <MiningHistoryTab />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );

  function renderCurrentSession() {
    if (!isMining) {
      return (
        <div className="py-12 text-center space-y-4">
          <Clock className="w-16 h-16 mx-auto text-muted-foreground opacity-50" />
          <p className="text-lg text-muted-foreground">No active mining session</p>
          <p className="text-sm text-muted-foreground">Start mining to see your stats here</p>
          <Button onClick={onClose} variant="outline" className="mt-4">
            Close
          </Button>
        </div>
      );
    }

    const progress = getProgress();
    const radius = 70;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    // Calculate timestamps
    const now = new Date();
    const elapsedMs = 24 * 60 * 60 * 1000 - timeRemaining;
    const startTime = new Date(now.getTime() - elapsedMs);
    const endTime = new Date(startTime.getTime() + 24 * 60 * 60 * 1000);

    // Expected 24h earnings
    const expectedEarnings = miningRate * 24;

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-6 py-4"
      >
        {/* Progress Ring */}
        <div className="flex flex-col items-center justify-center py-4">
          <div className="relative">
            <svg className="transform -rotate-90" width="180" height="180">
              <circle
                cx="90"
                cy="90"
                r={radius}
                stroke="hsl(var(--muted))"
                strokeWidth="12"
                fill="none"
                opacity="0.2"
              />
              <circle
                cx="90"
                cy="90"
                r={radius}
                stroke="hsl(var(--primary))"
                strokeWidth="12"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-500 drop-shadow-[0_0_8px_rgba(0,255,156,0.4)]"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-3xl font-mono font-bold text-primary drop-shadow-[0_0_8px_rgba(0,255,156,0.3)]">
                {formatTimeRemaining()}
              </div>
              <div className="text-sm text-muted-foreground mt-1">
                {progress.toFixed(1)}% Complete
              </div>
            </div>
          </div>
        </div>

        {/* Mining Details */}
        <div className="space-y-4 bg-muted/20 rounded-2xl p-4 border border-primary/10">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Start Time
              </div>
              <div className="text-sm font-medium">
                {startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="w-3 h-3" />
                End Time
              </div>
              <div className="text-sm font-medium">
                {endTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                <Zap className="w-3 h-3" />
                Current Rate
              </div>
              <div className="text-sm font-semibold text-primary">
                {miningRate.toFixed(6)} E-coin/hour
              </div>
            </div>
            <div className="text-xs text-muted-foreground">
              Basic Speed (1.0x)
            </div>
          </div>

          <div className="pt-2 border-t border-primary/10 space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground flex items-center gap-1">
                <TrendingUp className="w-4 h-4" />
                Earned So Far
              </div>
              <div className="text-lg font-bold text-primary animate-pulse">
                +{liveEarnings.toFixed(6)} E-coins
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="text-xs text-muted-foreground">
                Expected (24h)
              </div>
              <div className="text-sm font-semibold text-primary/80">
                {expectedEarnings.toFixed(6)} E-coins
              </div>
            </div>
          </div>
        </div>

        {/* Streak Info */}
        <div className="bg-primary/10 rounded-2xl p-4 border border-primary/20">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-primary" />
              <div>
                <div className="text-sm font-semibold">Current Streak</div>
                <div className="text-lg font-bold text-primary">Day 365 of 365</div>
              </div>
            </div>
          </div>
          <div className="relative w-full h-2 bg-muted/50 rounded-full overflow-hidden">
            <div
              className="absolute left-0 top-0 h-full bg-gradient-to-r from-primary to-primary-bright rounded-full"
              style={{ width: '100%' }}
            />
          </div>
          <div className="text-xs text-muted-foreground mt-2">
            ⚠️ Missing a day reduces streak by 3
          </div>
        </div>

        {/* Upgrade Prompt */}
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="bg-gradient-to-r from-primary/10 via-primary-bright/10 to-primary/10 rounded-2xl p-4 border border-primary/30 shadow-[0_0_20px_rgba(0,255,156,0.15)]"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold mb-1">Upgrade Mining Speed</div>
              <div className="text-xs text-muted-foreground">
                Increase your earnings by up to 25%
              </div>
            </div>
            <Button
              onClick={onUpgrade}
              size="sm"
              className="bg-primary hover:bg-primary-dark shadow-[0_0_20px_rgba(0,255,156,0.3)] hover:shadow-[0_0_30px_rgba(0,255,156,0.5)] transition-all"
            >
              <Zap className="w-4 h-4 mr-1" />
              Upgrade
            </Button>
          </div>
        </motion.div>

        <Button
          onClick={onClose}
          variant="outline"
          className="w-full border-primary/30 hover:bg-primary/10"
        >
          Close
        </Button>
      </motion.div>
    );
  }
};
