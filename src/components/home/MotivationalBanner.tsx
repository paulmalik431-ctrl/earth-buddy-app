import { memo, useMemo } from 'react';
import { cn } from '@/lib/utils';

interface MotivationalBannerProps {
  streak: number;
  balance: number;
  isMining: boolean;
  className?: string;
}

const messages = [
  { min: 0, max: 0, mining: false, text: "Start mining to grow your impact 🌱" },
  { min: 0, max: 0, mining: true, text: "You've started your climate journey! 🌍" },
  { min: 1, max: 6, mining: false, text: "Come back daily to build your streak 🔥" },
  { min: 1, max: 6, mining: true, text: "Great start! Keep mining to grow your ECOIN 💰" },
  { min: 7, max: 29, mining: false, text: "7-day streak! You're making a real impact 🌿" },
  { min: 7, max: 29, mining: true, text: "You're on fire! Every session counts 🔥" },
  { min: 30, max: 99, mining: false, text: "30-day warrior! Your dedication matters 💪" },
  { min: 30, max: 99, mining: true, text: "A month strong! Invite friends to grow faster 🚀" },
  { min: 100, max: 364, mining: false, text: "100-day legend! You're in the top tier 🏆" },
  { min: 100, max: 364, mining: true, text: "True climate champion. Keep going! 🌍" },
  { min: 365, max: 99999, mining: false, text: "365-day icon! You're changing the world 👑" },
  { min: 365, max: 99999, mining: true, text: "A year of impact. Legendary status! 👑" },
];

export const MotivationalBanner = memo(({
  streak,
  balance,
  isMining,
  className,
}: MotivationalBannerProps) => {
  const message = useMemo(() => {
    const match = messages.find(m =>
      streak >= m.min && streak <= m.max && m.mining === isMining
    );
    return match?.text || "Mine rewards for climate action 🌍";
  }, [streak, isMining]);

  return (
    <div className={cn(
      'text-center py-2',
      className
    )}>
      <p className="text-xs font-medium text-muted-foreground">{message}</p>
    </div>
  );
});

MotivationalBanner.displayName = 'MotivationalBanner';
