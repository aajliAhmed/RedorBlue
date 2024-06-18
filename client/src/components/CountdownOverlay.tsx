import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { sound } from '../lib/sound';

interface CountdownOverlayProps {
  roundNumber: number;
  endsAt: number | null;
  serverOffsetMs: number;
}

export function CountdownOverlay({ roundNumber, endsAt, serverOffsetMs }: CountdownOverlayProps) {
  const [step, setStep] = useState<'ROUND' | 3 | 2 | 1 | 'GO'>('ROUND');
  const lastSoundedRef = useRef<string>('');

  useEffect(() => {
    if (!endsAt) return;
    const tick = () => {
      const now = Date.now() + serverOffsetMs;
      const remaining = endsAt - now;
      if (remaining > 2400) {
        setStep('ROUND');
      } else if (remaining > 1600) {
        setStep(3);
      } else if (remaining > 800) {
        setStep(2);
      } else if (remaining > 220) {
        setStep(1);
      } else {
        setStep('GO');
      }
    };
    tick();
    const id = window.setInterval(tick, 60);
    return () => window.clearInterval(id);
  }, [endsAt, serverOffsetMs]);

  useEffect(() => {
    const key = `${roundNumber}-${step}`;
    if (lastSoundedRef.current === key) return;
    lastSoundedRef.current = key;
    if (step === 3 || step === 2 || step === 1) {
      sound.playCountdownPulse(false);
    } else if (step === 'GO') {
      sound.playCountdownPulse(true);
    }
  }, [step, roundNumber]);

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#09090B]/92 backdrop-blur-xl">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 flex items-center gap-3"
      >
        <span className="h-px w-10 bg-gradient-to-r from-transparent to-crimson/70" />
        <span className="font-mono text-xs font-semibold uppercase tracking-[0.38em] text-zinc-400">
          Manche {String(roundNumber).padStart(2, '0')}
        </span>
        <span className="h-px w-10 bg-gradient-to-l from-transparent to-electric/70" />
      </motion.div>

      <div className="relative flex h-48 w-full items-center justify-center">
        <AnimatePresence mode="wait">
          {step === 'ROUND' && (
            <motion.div
              key="round"
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.15 }}
              transition={{ duration: 0.35 }}
              className="text-center"
            >
              <h2 className="font-display text-4xl font-bold tracking-[0.14em] text-white sm:text-6xl">
                PRÉPAREZ-VOUS
              </h2>
              <p className="mt-3 text-sm tracking-[0.2em] text-zinc-500 uppercase">
                Faites confiance… ou survivez seul.
              </p>
            </motion.div>
          )}

          {typeof step === 'number' && (
            <motion.div
              key={step}
              initial={{ opacity: 0, scale: 1.45, filter: 'blur(8px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.72, filter: 'blur(6px)' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex items-center justify-center"
            >
              <span
                className={`font-display text-[9rem] font-bold leading-none tabular-nums sm:text-[12rem] ${
                  step === 3
                    ? 'text-white'
                    : step === 2
                    ? 'text-electric text-glow-blue'
                    : 'text-crimson text-glow-red'
                }`}
              >
                {step}
              </span>
            </motion.div>
          )}

          {step === 'GO' && (
            <motion.div
              key="go"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="text-center"
            >
              <span className="font-display text-5xl font-bold tracking-[0.22em] text-white sm:text-7xl">
                CHOISISSEZ
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
