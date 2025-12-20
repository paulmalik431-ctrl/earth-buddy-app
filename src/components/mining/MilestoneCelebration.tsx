import { useEffect, useState, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flame, Star, Trophy, Crown, Zap } from "lucide-react";

interface MilestoneCelebrationProps {
  show: boolean;
  milestone: number;
  onComplete?: () => void;
}

const MILESTONE_CONFIG: Record<number, {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  gradient: string;
  particleColor: string;
  boost: string;
}> = {
  3: {
    title: "3 Day Streak!",
    subtitle: "You're building momentum!",
    icon: <Flame className="w-12 h-12" />,
    gradient: "from-orange-500 to-amber-500",
    particleColor: "bg-orange-400",
    boost: "+1% boost unlocked",
  },
  7: {
    title: "Week Warrior!",
    subtitle: "7 days of dedication!",
    icon: <Star className="w-12 h-12" />,
    gradient: "from-yellow-500 to-orange-500",
    particleColor: "bg-yellow-400",
    boost: "+2% boost unlocked",
  },
  14: {
    title: "Two Week Champion!",
    subtitle: "Unstoppable force!",
    icon: <Trophy className="w-12 h-12" />,
    gradient: "from-emerald-500 to-teal-500",
    particleColor: "bg-emerald-400",
    boost: "+3% boost unlocked",
  },
  30: {
    title: "Monthly Legend!",
    subtitle: "30 days of climate action!",
    icon: <Crown className="w-12 h-12" />,
    gradient: "from-purple-500 to-pink-500",
    particleColor: "bg-purple-400",
    boost: "+5% boost unlocked",
  },
};

const Particle = memo(({ index, color, delay }: { index: number; color: string; delay: number }) => {
  const angle = (index / 20) * Math.PI * 2;
  const distance = 120 + Math.random() * 80;
  
  return (
    <motion.div
      className={`absolute w-3 h-3 ${color} rounded-full`}
      style={{
        boxShadow: `0 0 12px 3px currentColor`,
      }}
      initial={{ 
        x: 0, 
        y: 0, 
        opacity: 0,
        scale: 0,
      }}
      animate={{
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
        opacity: [0, 1, 1, 0],
        scale: [0, 1.5, 1, 0],
      }}
      transition={{
        duration: 1.5,
        delay: delay,
        ease: "easeOut",
      }}
    />
  );
});

Particle.displayName = "Particle";

const ConfettiPiece = memo(({ index }: { index: number }) => {
  const colors = ["bg-yellow-400", "bg-orange-400", "bg-pink-400", "bg-purple-400", "bg-emerald-400"];
  const randomColor = colors[index % colors.length];
  const randomX = (Math.random() - 0.5) * 400;
  const randomRotation = Math.random() * 720 - 360;
  
  return (
    <motion.div
      className={`absolute w-2 h-4 ${randomColor} rounded-sm`}
      initial={{ 
        x: 0, 
        y: -100, 
        opacity: 0,
        rotate: 0,
        scale: 0,
      }}
      animate={{
        x: randomX,
        y: [0, 300],
        opacity: [0, 1, 1, 0],
        rotate: randomRotation,
        scale: [0, 1, 1, 0.5],
      }}
      transition={{
        duration: 2,
        delay: Math.random() * 0.5,
        ease: "easeOut",
      }}
    />
  );
});

ConfettiPiece.displayName = "ConfettiPiece";

export const MilestoneCelebration = memo(({ show, milestone, onComplete }: MilestoneCelebrationProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const config = MILESTONE_CONFIG[milestone];

  useEffect(() => {
    if (show && config) {
      setIsVisible(true);
      
      // Vibrate pattern for celebration
      if (navigator.vibrate) {
        navigator.vibrate([100, 50, 100, 50, 200]);
      }

      const timer = setTimeout(() => {
        setIsVisible(false);
        onComplete?.();
      }, 3500);

      return () => clearTimeout(timer);
    }
  }, [show, config, onComplete]);

  if (!config) return null;

  return (
    <AnimatePresence>
      {isVisible && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50">
          {/* Backdrop pulse */}
          <motion.div
            className="absolute inset-0 bg-black/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.5, 0.3] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          />

          {/* Radial burst */}
          <motion.div
            className={`absolute w-[600px] h-[600px] rounded-full bg-gradient-to-r ${config.gradient}`}
            style={{ filter: 'blur(100px)' }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 1.5, 2], opacity: [0, 0.4, 0] }}
            transition={{ duration: 2, ease: "easeOut" }}
          />

          {/* Confetti */}
          {[...Array(30)].map((_, i) => (
            <ConfettiPiece key={`confetti-${i}`} index={i} />
          ))}

          {/* Particles */}
          {[...Array(20)].map((_, i) => (
            <Particle 
              key={`particle-${i}`} 
              index={i} 
              color={config.particleColor}
              delay={0.2 + i * 0.03}
            />
          ))}

          {/* Main celebration card */}
          <motion.div
            className="absolute text-center"
            initial={{ y: 80, opacity: 0, scale: 0.3 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -80, opacity: 0, scale: 0.5 }}
            transition={{ 
              duration: 0.6, 
              type: "spring",
              stiffness: 200,
              damping: 15,
            }}
          >
            <div className="relative">
              {/* Animated ring */}
              <motion.div
                className={`absolute -inset-4 rounded-[2rem] bg-gradient-to-r ${config.gradient}`}
                style={{ filter: 'blur(8px)' }}
                animate={{
                  opacity: [0.5, 1, 0.5],
                  scale: [1, 1.05, 1],
                }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />
              
              {/* Card content */}
              <div className={`relative bg-gradient-to-br ${config.gradient} text-white px-10 py-8 rounded-[2rem] shadow-2xl`}>
                {/* Icon with animation */}
                <motion.div
                  className="flex justify-center mb-4 text-white drop-shadow-lg"
                  animate={{
                    scale: [1, 1.2, 1],
                    rotate: [0, -10, 10, 0],
                  }}
                  transition={{
                    duration: 0.8,
                    repeat: 2,
                    ease: "easeInOut",
                  }}
                >
                  {config.icon}
                </motion.div>
                
                {/* Title */}
                <motion.div
                  className="text-3xl font-bold mb-2 tracking-tight"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: [0, 1.2, 1], opacity: 1 }}
                  transition={{ delay: 0.2, duration: 0.5 }}
                >
                  {config.title}
                </motion.div>
                
                {/* Subtitle */}
                <motion.div
                  className="text-lg font-medium opacity-90 mb-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  {config.subtitle}
                </motion.div>
                
                {/* Boost badge */}
                <motion.div
                  className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.6 }}
                >
                  <Zap className="w-4 h-4" />
                  <span className="text-sm font-semibold">{config.boost}</span>
                </motion.div>
              </div>
            </div>
          </motion.div>

          {/* Rotating stars */}
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={`star-${i}`}
              className="absolute"
              initial={{ opacity: 0, scale: 0 }}
              animate={{
                opacity: [0, 1, 0],
                scale: [0, 1, 0],
                rotate: 360,
              }}
              transition={{
                duration: 2,
                delay: 0.5 + i * 0.15,
                ease: "easeOut",
              }}
              style={{
                left: `${20 + i * 12}%`,
                top: `${15 + (i % 3) * 25}%`,
              }}
            >
              <Star className="w-6 h-6 text-yellow-300 fill-yellow-300" />
            </motion.div>
          ))}
        </div>
      )}
    </AnimatePresence>
  );
});

MilestoneCelebration.displayName = "MilestoneCelebration";
