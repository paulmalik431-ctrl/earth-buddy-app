import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface ReferralSuccessAnimationProps {
  show: boolean;
  onComplete?: () => void;
}

export const ReferralSuccessAnimation = ({ show, onComplete }: ReferralSuccessAnimationProps) => {
  const [confetti, setConfetti] = useState<Array<{ id: number; x: number; y: number; rotation: number; emoji: string }>>([]);

  useEffect(() => {
    if (show) {
      // Generate confetti (leaves and coins)
      const emojis = ["🌿", "🍃", "💰", "✨"];
      const newConfetti = Array.from({ length: 30 }, (_, i) => ({
        id: i,
        x: Math.random() * window.innerWidth,
        y: -50,
        rotation: Math.random() * 360,
        emoji: emojis[Math.floor(Math.random() * emojis.length)],
      }));
      setConfetti(newConfetti);

      // Complete animation
      const timer = setTimeout(() => {
        if (onComplete) onComplete();
      }, 2500);

      return () => clearTimeout(timer);
    }
  }, [show, onComplete]);

  return (
    <AnimatePresence>
      {show && (
        <div className="fixed inset-0 pointer-events-none z-50">
          {/* Confetti */}
          {confetti.map((item) => (
            <motion.div
              key={item.id}
              className="absolute text-2xl"
              style={{ left: item.x }}
              initial={{ y: item.y, opacity: 1, rotate: 0 }}
              animate={{
                y: window.innerHeight + 100,
                rotate: item.rotation + 720,
                opacity: [1, 1, 0],
              }}
              transition={{
                duration: 2.5,
                ease: "linear",
              }}
            >
              {item.emoji}
            </motion.div>
          ))}

          {/* Success message */}
          <div className="flex items-center justify-center h-screen">
            <motion.div
              className="bg-gradient-to-r from-primary to-primary-bright text-white px-8 py-6 rounded-3xl shadow-2xl text-center max-w-sm mx-4"
              initial={{ scale: 0, rotate: -10, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={{ scale: 0, rotate: 10, opacity: 0 }}
              transition={{ duration: 0.5, type: "spring" }}
            >
              <div className="text-5xl mb-3">🎊</div>
              <div className="text-2xl font-bold mb-2">+5% Referral Boost</div>
              <div className="text-sm opacity-90">New teammate joined!</div>
              <div className="text-sm opacity-90 mt-1">Your mining rate increased</div>
            </motion.div>
          </div>

          {/* Ring pulse around mining button */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <motion.div
              className="w-64 h-64 rounded-full border-4 border-primary-bright"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{
                scale: [0.8, 1.2, 0.8],
                opacity: [0, 1, 0],
              }}
              transition={{
                duration: 1.5,
                repeat: 1,
                ease: "easeInOut",
              }}
            />
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
