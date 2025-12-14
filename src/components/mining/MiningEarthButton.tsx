import { memo, useEffect, useState, useMemo } from "react";
import { Play, Zap } from "lucide-react";
import { useMining } from "@/contexts/MiningContext";
import { supabase } from "@/integrations/supabase/client";

interface MiningEarthButtonProps {
  onClick: () => void;
  isLoading: boolean;
}

export const MiningEarthButton = memo(({ onClick, isLoading }: MiningEarthButtonProps) => {
  const { isMining, getProgress, timeRemaining } = useMining();
  const progress = getProgress();
  const isLastFiveMinutes = timeRemaining < 5 * 60 * 1000;
  const isComplete = progress >= 100;
  const [activeMiners, setActiveMiners] = useState(0);

  // Memoize miner dots to prevent regeneration on every render
  const minerDots = useMemo(() => {
    if (!isMining || activeMiners === 0) return [];
    return Array.from({ length: Math.min(activeMiners, 20) }, (_, i) => ({
      id: `miner-${i}`,
      x: Math.random() * 100,
      y: Math.random() * 100,
    }));
  }, [isMining, activeMiners]);

  // Fetch active miners count - reduced frequency
  useEffect(() => {
    if (!isMining) return;
    
    const fetchActiveMiners = async () => {
      const { count } = await supabase
        .from("mining_sessions")
        .select("id", { count: 'exact', head: true })
        .eq("status", "active");
      
      setActiveMiners(count || 0);
    };

    fetchActiveMiners();
    const interval = setInterval(fetchActiveMiners, 60000); // Update every 60 seconds
    return () => clearInterval(interval);
  }, [isMining]);

  // Calculate fill height based on progress
  const fillHeight = isMining ? `${progress}%` : '100%';

  return (
    <div className="relative w-52 h-52">
      {/* Progress Ring - CSS only, no JS animation */}
      {isMining && (
        <svg className="absolute inset-0 w-full h-full -rotate-90" width="220" height="220">
          <circle
            cx="110"
            cy="110"
            r={90}
            stroke="hsl(var(--muted))"
            strokeWidth="8"
            fill="none"
          />
          <circle
            cx="110"
            cy="110"
            r={90}
            stroke="hsl(var(--primary-bright))"
            strokeWidth="8"
            fill="none"
            strokeDasharray={2 * Math.PI * 90}
            strokeDashoffset={2 * Math.PI * 90 - (progress / 100) * 2 * Math.PI * 90}
            strokeLinecap="round"
            className="transition-all duration-1000"
          />
        </svg>
      )}

      {/* Main Earth Button */}
      <button
        onClick={onClick}
        disabled={isLoading}
        className="relative w-52 h-52 rounded-full overflow-hidden border-4 border-white/20 dark:border-white/10 shadow-2xl transition-all duration-300 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
        style={{
          boxShadow: isMining
            ? "0 0 40px rgba(0,255,156,0.6), 0 0 80px rgba(0,255,156,0.4)"
            : undefined,
        }}
      >
        {/* Earth Background with Gradient - CSS animation only */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#0B8793] via-[#00C46A] to-[#0B8793] opacity-90">
          {/* Rotating Earth Texture - CSS animation */}
          <div
            className={`absolute inset-0 opacity-30 ${isMining ? 'animate-spin-slow' : ''}`}
            style={{
              backgroundImage: `radial-gradient(circle at 30% 40%, #00C46A 0%, transparent 50%), 
                               radial-gradient(circle at 70% 60%, #00FF9C 0%, transparent 40%),
                               radial-gradient(circle at 50% 80%, #0B8793 0%, transparent 60%)`,
            }}
          />

          {/* Static Continents Pattern */}
          <div className="absolute inset-0 opacity-20">
            <div className="absolute w-8 h-6 bg-[#00C46A] rounded-full" style={{ left: '20%', top: '30%' }} />
            <div className="absolute w-10 h-5 bg-[#00C46A] rounded-full" style={{ left: '50%', top: '40%' }} />
            <div className="absolute w-6 h-4 bg-[#00C46A] rounded-full" style={{ left: '70%', top: '60%' }} />
          </div>
        </div>

        {/* Wave Fill - CSS animation only */}
        <div
          className="absolute bottom-0 left-0 right-0 transition-all duration-1000 ease-linear"
          style={{ height: fillHeight }}
        >
          <svg
            className="absolute bottom-0 w-full"
            viewBox="0 0 200 100"
            preserveAspectRatio="none"
            style={{ height: "120%" }}
          >
            <defs>
              <linearGradient id="waveGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#00FF9C" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#00C46A" stopOpacity="0.9" />
              </linearGradient>
            </defs>

            {/* Static waves - no animation for performance */}
            <path
              d="M0,30 Q25,20 50,30 T100,30 T150,30 T200,30 L200,100 L0,100 Z"
              fill="url(#waveGradient)"
              opacity="0.6"
              className={isMining ? "animate-wave-slow" : ""}
            />
            <path
              d="M0,45 Q25,40 50,45 T100,45 T150,45 T200,45 L200,100 L0,100 Z"
              fill="url(#waveGradient)"
              opacity="0.7"
            />
          </svg>
        </div>

        {/* Minimal miner dots - only show a few */}
        {isMining && minerDots.slice(0, 8).map((dot) => (
          <div
            key={dot.id}
            className="absolute w-1.5 h-1.5 rounded-full bg-[#00FF9C] animate-pulse"
            style={{
              left: `${dot.x}%`,
              top: `${dot.y}%`,
              boxShadow: "0 0 8px rgba(0,255,156,0.9)",
            }}
          />
        ))}

        {/* Completion indicator */}
        {isComplete && (
          <div className="absolute inset-0 rounded-full border-4 border-[#00FF9C] animate-ping" />
        )}

        {/* Center Text */}
        <div className="relative z-10 flex flex-col items-center justify-center h-full text-white drop-shadow-lg">
          {isLoading ? (
            <span className="text-lg font-bold">Loading...</span>
          ) : isComplete ? (
            <>
              <span className="text-3xl mb-2">✅</span>
              <span className="text-sm font-bold">Mining Complete</span>
            </>
          ) : isMining ? (
            <>
              <Zap className="w-16 h-16 mb-2 animate-pulse" />
              <span className="text-lg font-bold">Mining... 🌍</span>
            </>
          ) : (
            <>
              <Play className="w-16 h-16 mb-2" />
              <span className="text-lg font-bold">Start Mining</span>
            </>
          )}
        </div>

        {/* Active Miners Count */}
        {isMining && activeMiners > 0 && (
          <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 text-center text-xs text-muted-foreground whitespace-nowrap">
            <span className="text-primary font-semibold">
              🌍 {activeMiners.toLocaleString()}
            </span>{" "}
            miners active
          </div>
        )}

        {/* Last 5 Minutes Alert */}
        {isLastFiveMinutes && !isComplete && (
          <div className="absolute inset-0 rounded-full border-4 border-destructive animate-pulse" />
        )}
      </button>
    </div>
  );
});