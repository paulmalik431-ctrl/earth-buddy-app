import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface StreakCelebrationProps {
  show: boolean;
  streakDays: number;
  onComplete?: () => void;
}

export const StreakCelebration = ({ show, streakDays, onComplete }: StreakCelebrationProps) => {
  const [flames, setFlames] = useState<Array<{ id: number; x: number; delay: number }>>([]);

  useEffect(() => {
    if (show) {
      // Generate flame particles
      const newFlames = Array.from({ length: 12 }, (_, i) => ({
        id: i,
        x: (Math.random() - 0.5) * 200,
        delay: Math.random() * 0.3,
      }));
      setFlames(newFlames);

      // Vibrate on mobile
      if (navigator.vibrate) {
        navigator.vibrate([100, 50, 100]);
      }

      // Complete after animation
      const timer = setTimeout(() => {
        onComplete?.();
      }, 2500);

      return () => clearTimeout(timer);
    }
  }, [show, onComplete]);

  return (
    <AnimatePresence>
      {show && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50">
          {/* Background glow */}
          <motion.div
            className="absolute w-96 h-96 rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(251,146,60,0.3) 0%, transparent 70%)',
            }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 2, 2.5], opacity: [0, 0.8, 0] }}
            transition={{ duration: 2, ease: "easeOut" }}
          />

          {/* Rising flame particles */}
          {flames.map((flame) => (
            <motion.div
              key={flame.id}
              className="absolute"
              initial={{ y: 100, x: flame.x, opacity: 0, scale: 0 }}
              animate={{
                y: [-50, -200],
                opacity: [0, 1, 1, 0],
                scale: [0.5, 1.2, 0.8],
              }}
              transition={{
                duration: 1.5,
                delay: flame.delay,
                ease: "easeOut",
              }}
            >
              <svg viewBox="0 0 24 24" className="w-8 h-8">
                <path
                  d="M12 23C16.4183 23 20 19.4183 20 15C20 10.5 16 6 12 2C8 6 4 10.5 4 15C4 19.4183 7.58172 23 12 23Z"
                  className="fill-orange-500"
                />
                <path
                  d="M12 20C14.7614 20 17 17.7614 17 15C17 12.5 14.5 9.5 12 6C9.5 9.5 7 12.5 7 15C7 17.7614 9.23858 20 12 20Z"
                  className="fill-yellow-400"
                />
              </svg>
            </motion.div>
          ))}

          {/* Main celebration card */}
          <motion.div
            className="absolute text-center"
            initial={{ y: 50, opacity: 0, scale: 0.5 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -50, opacity: 0, scale: 0.8 }}
            transition={{ 
              duration: 0.5, 
              ease: "easeOut",
              type: "spring",
              stiffness: 200,
            }}
          >
            <div className="relative">
              {/* Glowing border */}
              <motion.div
                className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-orange-500 via-yellow-400 to-orange-500 blur-md"
                animate={{
                  opacity: [0.5, 1, 0.5],
                }}
                transition={{
                  duration: 1,
                  repeat: 2,
                  ease: "easeInOut",
                }}
              />
              
              {/* Card content */}
              <div className="relative bg-gradient-to-br from-orange-500 to-yellow-500 text-white px-8 py-6 rounded-3xl shadow-2xl">
                {/* Fire icon */}
                <motion.div
                  className="text-5xl mb-2"
                  animate={{
                    scale: [1, 1.2, 1],
                    rotate: [0, -5, 5, 0],
                  }}
                  transition={{
                    duration: 0.5,
                    repeat: 3,
                    ease: "easeInOut",
                  }}
                >
                  🔥
                </motion.div>
                
                {/* Streak count */}
                <motion.div
                  className="text-4xl font-bold mb-1"
                  initial={{ scale: 0 }}
                  animate={{ scale: [0, 1.3, 1] }}
                  transition={{ delay: 0.2, duration: 0.4 }}
                >
                  {streakDays} Day{streakDays !== 1 ? 's' : ''}!
                </motion.div>
                
                {/* Message */}
                <motion.div
                  className="text-lg font-medium opacity-90"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  Streak Updated
                </motion.div>
                
                {/* Subtitle */}
                <motion.div
                  className="text-sm opacity-75 mt-1"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                >
                  Keep mining daily to grow your streak!
                </motion.div>
              </div>
            </div>
          </motion.div>

          {/* Sparkles */}
          {[...Array(8)].map((_, i) => (
            <motion.div
              key={`sparkle-${i}`}
              className="absolute w-2 h-2 bg-yellow-300 rounded-full"
              style={{
                boxShadow: '0 0 10px 2px rgba(253, 224, 71, 0.8)',
              }}
              initial={{ 
                x: 0, 
                y: 0, 
                opacity: 0,
                scale: 0,
              }}
              animate={{
                x: Math.cos((i / 8) * Math.PI * 2) * 150,
                y: Math.sin((i / 8) * Math.PI * 2) * 150,
                opacity: [0, 1, 0],
                scale: [0, 1.5, 0],
              }}
              transition={{
                duration: 1.2,
                delay: 0.3 + i * 0.05,
                ease: "easeOut",
              }}
            />
          ))}
        </div>
      )}
    </AnimatePresence>
  );
};
