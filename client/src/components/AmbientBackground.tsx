import { motion } from 'framer-motion';

export type AmbientMood = 'neutral' | 'red' | 'blue' | 'victory' | 'elimination' | 'tension';

interface AmbientBackgroundProps {
  mood?: AmbientMood;
}

export function AmbientBackground({ mood = 'neutral' }: AmbientBackgroundProps) {
  const leftOpacity =
    mood === 'red' || mood === 'elimination'
      ? 0.34
      : mood === 'blue' || mood === 'victory'
      ? 0.08
      : mood === 'tension'
      ? 0.24
      : 0.16;

  const rightOpacity =
    mood === 'blue' || mood === 'victory'
      ? 0.36
      : mood === 'red' || mood === 'elimination'
      ? 0.08
      : mood === 'tension'
      ? 0.24
      : 0.16;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#09090B]">
      {/* Architectural faint hairline grid */}
      <div className="absolute inset-0 bg-grid-faint [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]" />

      {/* Left crimson ambient field */}
      <motion.div
        animate={{
          opacity: leftOpacity,
          scale: mood === 'red' || mood === 'elimination' ? 1.15 : 1,
        }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="absolute -left-[18%] top-[10%] h-[70vmax] w-[70vmax] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(239,68,68,0.68) 0%, rgba(153,27,27,0.22) 40%, transparent 70%)',
          filter: 'blur(90px)',
        }}
      />

      {/* Right electric blue ambient field */}
      <motion.div
        animate={{
          opacity: rightOpacity,
          scale: mood === 'blue' || mood === 'victory' ? 1.15 : 1,
        }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="absolute -right-[18%] bottom-[5%] h-[70vmax] w-[70vmax] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(59,130,246,0.68) 0%, rgba(29,78,216,0.22) 40%, transparent 70%)',
          filter: 'blur(90px)',
        }}
      />

      {/* Tension center pulse vignette */}
      {mood === 'tension' && (
        <motion.div
          animate={{ opacity: [0.06, 0.16, 0.06] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at center, transparent 35%, rgba(239,68,68,0.35) 100%)',
          }}
        />
      )}

      {/* Subtle scanning light bar */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent animate-scan opacity-40" />

      {/* Center depth vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 42%, rgba(9,9,11,0.86) 100%)',
        }}
      />

      {/* Film grain */}
      <div className="noise-overlay absolute inset-0" />
    </div>
  );
}
