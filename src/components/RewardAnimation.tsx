import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface RewardAnimationProps {
  show: boolean;
  amount: number;
  onComplete?: () => void;
}

export const RewardAnimation = ({ show, amount, onComplete }: RewardAnimationProps) => {
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number }>>([]);

  useEffect(() => {
    if (show) {
      // Generate particles
      const newParticles = Array.from({ length: 20 }, (_, i) => ({
        id: i,
        x: Math.random() * 300 - 150,
        y: Math.random() * 300 - 150,
      }));
      setParticles(newParticles);

      // Trigger vibration on mobile
      if (navigator.vibrate) {
        navigator.vibrate(200);
      }

      // Complete animation after duration
      const timer = setTimeout(() => {
        if (onComplete) onComplete();
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [show, onComplete]);

  return (
    <AnimatePresence>
      {show && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50">
          {/* Particle explosion */}
          {particles.map((particle) => (
            <motion.div
              key={particle.id}
              className="absolute w-3 h-3 rounded-full bg-primary-bright"
              initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
              animate={{
                x: particle.x,
                y: particle.y,
                scale: [0, 1, 0],
                opacity: [1, 1, 0],
              }}
              transition={{
                duration: 1.2,
                ease: "easeOut",
              }}
            />
          ))}

          {/* Floating text */}
          <motion.div
            className="absolute text-center"
            initial={{ y: 0, opacity: 0, scale: 0.5 }}
            animate={{ y: -100, opacity: 1, scale: 1 }}
            exit={{ y: -150, opacity: 0 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
          >
            <div className="bg-gradient-to-r from-primary to-primary-bright text-white px-6 py-3 rounded-2xl shadow-2xl">
              <div className="text-3xl font-bold mb-1">🎉</div>
              <div className="text-xl font-bold">+{amount.toFixed(6)} ECOIN</div>
              <div className="text-sm opacity-90">mined successfully!</div>
            </div>
          </motion.div>

          {/* Glow pulse */}
          <motion.div
            className="absolute w-64 h-64 rounded-full bg-primary-bright/20 blur-3xl"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [1, 2, 1], opacity: [0.5, 0, 0] }}
            transition={{ duration: 1.5, ease: "easeOut" }}
          />
        </div>
      )}
    </AnimatePresence>
  );
};
