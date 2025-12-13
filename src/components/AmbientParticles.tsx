import { useEffect, useState, memo } from "react";

interface Particle {
  id: number;
  left: string;
  delay: string;
  duration: string;
  floatX: string;
}

export const AmbientParticles = memo(() => {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    // Check if user prefers reduced motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    // Reduce to 6 particles for better performance
    const newParticles: Particle[] = Array.from({ length: 6 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      delay: `${Math.random() * 15}s`,
      duration: `${20 + Math.random() * 10}s`,
      floatX: `${(Math.random() - 0.5) * 80}px`,
    }));

    setParticles(newParticles);
  }, []);

  if (particles.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 0 }}>
      {particles.map((particle) => (
        <div
          key={particle.id}
          className="ambient-particle"
          style={{
            left: particle.left,
            animationDelay: particle.delay,
            animationDuration: particle.duration,
            '--float-x': particle.floatX,
            willChange: 'transform, opacity',
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
});
