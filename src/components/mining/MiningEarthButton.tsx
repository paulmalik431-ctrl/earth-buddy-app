import { motion } from "framer-motion";
import { Play, Zap } from "lucide-react";
import { useMining } from "@/contexts/MiningContext";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface MiningEarthButtonProps {
  onClick: () => void;
  isLoading: boolean;
}

export const MiningEarthButton = ({ onClick, isLoading }: MiningEarthButtonProps) => {
  const { isMining, getProgress, timeRemaining } = useMining();
  const progress = getProgress();
  const isLastFiveMinutes = timeRemaining < 5 * 60 * 1000;
  const isComplete = progress >= 100;
  const [activeMiners, setActiveMiners] = useState(0);
  const [minerDots, setMinerDots] = useState<Array<{ id: string; x: number; y: number }>>([]);

  // Fetch active miners count
  useEffect(() => {
    const fetchActiveMiners = async () => {
      const { data } = await supabase
        .from("mining_sessions")
        .select("id")
        .eq("status", "active");
      
      const count = data?.length || 0;
      setActiveMiners(count);

      // Generate random dots representing global miners
      const dots = Array.from({ length: Math.min(count, 50) }, (_, i) => ({
        id: `miner-${i}`,
        x: Math.random() * 100,
        y: Math.random() * 100,
      }));
      setMinerDots(dots);
    };

    fetchActiveMiners();
    const interval = setInterval(fetchActiveMiners, 15000); // Update every 15 seconds
    return () => clearInterval(interval);
  }, []);

  // Calculate fill height based on progress
  // Idle state: full circle. Mining: starts empty and fills gradually
  const fillHeight = isMining ? `${progress}%` : '100%';

  return (
    <div className="relative w-52 h-52">
      {/* Progress Ring */}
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
            className="transition-all duration-500"
          />
        </svg>
      )}

      {/* Main Earth Button */}
      <button
        onClick={onClick}
        disabled={isLoading}
        className="relative w-52 h-52 rounded-full overflow-hidden border-4 border-white/20 dark:border-white/10 shadow-2xl transition-all duration-500 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
        style={{
          boxShadow: isMining
            ? "0 0 40px rgba(0,255,156,0.6), 0 0 80px rgba(0,255,156,0.4)"
            : undefined,
        }}
      >
        {/* Earth Background with Gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#0B8793] via-[#00C46A] to-[#0B8793] opacity-90">
          {/* Rotating Earth Texture */}
          <motion.div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage: `radial-gradient(circle at 30% 40%, #00C46A 0%, transparent 50%), 
                               radial-gradient(circle at 70% 60%, #00FF9C 0%, transparent 40%),
                               radial-gradient(circle at 50% 80%, #0B8793 0%, transparent 60%)`,
            }}
            animate={isMining ? { rotate: 360 } : {}}
            transition={{
              duration: 120,
              repeat: Infinity,
              ease: "linear",
            }}
          />

          {/* Continents Pattern */}
          <div className="absolute inset-0 opacity-20">
            {[...Array(8)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute rounded-full bg-[#00C46A]"
                style={{
                  width: `${20 + Math.random() * 30}px`,
                  height: `${15 + Math.random() * 20}px`,
                  left: `${Math.random() * 80}%`,
                  top: `${Math.random() * 80}%`,
                }}
                animate={isMining ? { rotate: 360 } : {}}
                transition={{
                  duration: 120,
                  repeat: Infinity,
                  ease: "linear",
                  delay: i * 0.5,
                }}
              />
            ))}
          </div>
        </div>

        {/* Wave Fill Animation - shows full when idle, fills progressively when mining */}
        <div
          className="absolute bottom-0 left-0 right-0 transition-all duration-1000 ease-linear"
          style={{ height: fillHeight }}
        >
          {/* Wave Layers */}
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

            {/* Wave 1 */}
            <motion.path
              d="M0,30 Q25,20 50,30 T100,30 T150,30 T200,30 L200,100 L0,100 Z"
              fill="url(#waveGradient)"
              opacity="0.6"
              animate={isMining ? { x: [-200, 0] } : {}}
              transition={{
                duration: 8,
                repeat: Infinity,
                ease: "linear",
              }}
            />

            {/* Wave 2 */}
            <motion.path
              d="M0,40 Q25,35 50,40 T100,40 T150,40 T200,40 L200,100 L0,100 Z"
              fill="url(#waveGradient)"
              opacity="0.5"
              animate={isMining ? { x: [0, -200] } : {}}
              transition={{
                duration: 6,
                repeat: Infinity,
                ease: "linear",
              }}
            />

            {/* Wave 3 */}
            <motion.path
              d="M0,50 Q25,45 50,50 T100,50 T150,50 T200,50 L200,100 L0,100 Z"
              fill="url(#waveGradient)"
              opacity="0.7"
              animate={isMining ? { x: [-200, 0] } : {}}
              transition={{
                duration: 10,
                repeat: Infinity,
                ease: "linear",
              }}
            />
          </svg>
        </div>

        {/* Global Miner Dots */}
        {isMining && minerDots.length > 0 && (
          <>
            {minerDots.map((dot) => (
              <motion.div
                key={dot.id}
                className="absolute w-1.5 h-1.5 rounded-full bg-[#00FF9C]"
                style={{
                  left: `${dot.x}%`,
                  top: `${dot.y}%`,
                  boxShadow: "0 0 8px rgba(0,255,156,0.9)",
                }}
                animate={{
                  opacity: [0.4, 1, 0.4],
                  scale: [1, 1.3, 1],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: Math.random() * 2,
                }}
              />
            ))}
          </>
        )}

        {/* Environmental Elements */}
        {isMining && progress > 10 && (
          <>
            {/* Wind Turbines */}
            {[...Array(3)].map((_, i) => (
              <motion.div
                key={`turbine-${i}`}
                className="absolute text-white/60"
                style={{
                  left: `${20 + i * 30}%`,
                  top: `${30 + i * 10}%`,
                  fontSize: "16px",
                }}
                animate={{ rotate: 360 }}
                transition={{
                  duration: 3 + i,
                  repeat: Infinity,
                  ease: "linear",
                }}
              >
                🌀
              </motion.div>
            ))}

            {/* Solar Panels */}
            {progress > 30 && (
              <>
                {[...Array(2)].map((_, i) => (
                  <motion.div
                    key={`solar-${i}`}
                    className="absolute text-white/60"
                    style={{
                      right: `${15 + i * 35}%`,
                      top: `${40 + i * 15}%`,
                      fontSize: "14px",
                    }}
                    animate={{ opacity: [0.4, 0.8, 0.4] }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: i * 0.5,
                    }}
                  >
                    ☀️
                  </motion.div>
                ))}
              </>
            )}

            {/* Floating Leaves */}
            {progress > 60 && (
              <>
                {[...Array(4)].map((_, i) => (
                  <motion.div
                    key={`leaf-${i}`}
                    className="absolute text-white/50"
                    style={{
                      left: `${10 + i * 25}%`,
                      bottom: "20%",
                      fontSize: "12px",
                    }}
                    animate={{
                      y: [-20, -80],
                      x: [0, Math.sin(i) * 20],
                      opacity: [0, 1, 0],
                    }}
                    transition={{
                      duration: 3 + i * 0.5,
                      repeat: Infinity,
                      ease: "easeOut",
                      delay: i * 0.7,
                    }}
                  >
                    🍃
                  </motion.div>
                ))}
              </>
            )}
          </>
        )}

        {/* Completion Ripple Effect */}
        {isComplete && (
          <>
            {[...Array(3)].map((_, i) => (
              <motion.div
                key={`ripple-${i}`}
                className="absolute inset-0 rounded-full border-4 border-[#00FF9C]"
                initial={{ scale: 1, opacity: 0.8 }}
                animate={{ scale: 1.5, opacity: 0 }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  delay: i * 0.6,
                  ease: "easeOut",
                }}
              />
            ))}
          </>
        )}

        {/* Breathing Pulse (every 6 hours = 25% progress) */}
        {isMining && progress % 25 < 2 && !isComplete && (
          <motion.div
            className="absolute inset-0 rounded-full bg-[#00FF9C]/20"
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.3, 0, 0.3],
            }}
            transition={{
              duration: 3,
              repeat: 2,
              ease: "easeInOut",
            }}
          />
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
              {progress > 20 && (
                <span className="text-xs mt-2 opacity-80">
                  Offsetting your carbon footprint 🌱
                </span>
              )}
            </>
          ) : (
            <>
              <Play className="w-16 h-16 mb-2" />
              <span className="text-lg font-bold">Start Mining</span>
            </>
          )}
        </div>

        {/* Active Miners Count (Below Earth) */}
        {isMining && activeMiners > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 text-center text-xs text-muted-foreground whitespace-nowrap"
          >
            <span className="text-primary font-semibold">
              🌍 {activeMiners.toLocaleString()}
            </span>{" "}
            miners active globally
          </motion.div>
        )}

        {/* Last 5 Minutes Alert */}
        {isLastFiveMinutes && !isComplete && (
          <motion.div
            className="absolute inset-0 rounded-full border-4 border-destructive"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{
              duration: 1,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        )}
      </button>
    </div>
  );
};
