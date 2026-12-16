import React, { useMemo } from 'react';

const COLORS = ['#A855F7', '#10B981', '#38BDF8', '#D946EF', '#34D399', '#C084FC'];

/**
 * To'g'ri javob tanlanganda GPU-kompozitorda ishlaydigan yengil zarracha chaqnashi.
 */
export function ConfettiBurst({ triggerKey }) {
  const particles = useMemo(() => {
    if (!triggerKey) return [];
    return Array.from({ length: 18 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.25;
      const dist = 48 + Math.random() * 88;
      return {
        id: `${triggerKey}-${i}`,
        tx: `${Math.round(Math.cos(angle) * dist)}px`,
        ty: `${Math.round(Math.sin(angle) * dist - 26)}px`,
        rot: `${Math.round((Math.random() - 0.5) * 520)}deg`,
        color: COLORS[i % COLORS.length],
        size: 6 + (i % 4) * 2,
      };
    });
  }, [triggerKey]);

  if (!triggerKey || particles.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden flex items-center justify-center z-20"
    >
      {particles.map((p) => (
        <span
          key={p.id}
          className="animate-confetti-piece absolute rounded-sm"
          style={{
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            '--tx': p.tx,
            '--ty': p.ty,
            '--rot': p.rot,
          }}
        />
      ))}
    </div>
  );
}
