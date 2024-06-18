import { motion } from 'framer-motion';
import { ArrowRight, Users, ShieldCheck, Sparkles, Skull } from 'lucide-react';
import { sound } from '../lib/sound';

interface HomeScreenProps {
  onCreateClick: () => void;
  onJoinClick: () => void;
  onOpenRules: () => void;
}

export function HomeScreen({ onCreateClick, onJoinClick, onOpenRules }: HomeScreenProps) {
  return (
    <main className="relative z-10 flex min-h-[calc(100vh-80px)] w-full flex-col items-center justify-center px-4 pb-12 pt-4 sm:px-6">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center text-center">
        {/* Eyebrow status pill */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="mb-8 inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.03] px-4 py-1.5 backdrop-blur-md"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-crimson shadow-[0_0_8px_#EF4444]" />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.28em] text-zinc-400 sm:text-[11px]">
            Expérience psychologique · 5 à 21 joueurs
          </span>
          <span className="h-1.5 w-1.5 rounded-full bg-electric shadow-[0_0_8px_#3B82F6]" />
        </motion.div>

        {/* Monumental Logo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="relative select-none"
        >
          <h1 className="font-display text-[3.5rem] font-bold leading-[0.9] tracking-[-0.04em] sm:text-[5.75rem] md:text-[7.25rem] lg:text-[8.25rem]">
            <span className="text-crimson text-glow-red">RED</span>
            <span className="mx-3 inline-block align-middle text-[1.5rem] font-light tracking-[0.25em] text-zinc-600 sm:mx-5 sm:text-[2.25rem] md:text-[2.75rem]">
              OR
            </span>
            <span className="text-electric text-glow-blue">BLUE</span>
          </h1>

          {/* Glowing dual hairline divider */}
          <div className="mx-auto mt-5 flex h-[2px] w-48 items-center overflow-hidden rounded-full sm:w-72">
            <div className="h-full w-1/2 bg-gradient-to-r from-transparent via-crimson to-crimson/60" />
            <div className="h-full w-1/2 bg-gradient-to-l from-transparent via-electric to-electric/60" />
          </div>
        </motion.div>

        {/* Exact Slogan */}
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.14 }}
          className="mt-7 max-w-xl font-display text-lg font-normal tracking-wide text-zinc-300 sm:text-xl md:text-2xl"
        >
          “One choice. One consequence. Everyone&apos;s fate.”
        </motion.p>

        {/* Primary CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.24 }}
          className="mt-10 flex w-full max-w-md flex-col gap-3.5 sm:max-w-lg sm:flex-row sm:gap-4"
        >
          <button
            type="button"
            onClick={() => {
              sound.unlock();
              sound.playClick();
              onCreateClick();
            }}
            className="group relative flex flex-1 items-center justify-center gap-2.5 overflow-hidden rounded-2xl border border-red-400/35 bg-gradient-to-br from-crimson via-red-600 to-red-800 px-7 py-4 font-display text-sm font-bold uppercase tracking-[0.2em] text-white shadow-[0_18px_50px_-14px_rgba(239,68,68,0.65)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_60px_-12px_rgba(239,68,68,0.85)] active:translate-y-0"
          >
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
            <span>CREATE GAME</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </button>

          <button
            type="button"
            onClick={() => {
              sound.unlock();
              sound.playClick();
              onJoinClick();
            }}
            className="group glass flex flex-1 items-center justify-center gap-2.5 rounded-2xl border border-blue-400/35 px-7 py-4 font-display text-sm font-bold uppercase tracking-[0.2em] text-white shadow-[0_16px_45px_-16px_rgba(59,130,246,0.55)] transition duration-300 hover:-translate-y-0.5 hover:border-blue-400/65 hover:bg-blue-500/15 hover:shadow-[0_20px_55px_-14px_rgba(59,130,246,0.75)] active:translate-y-0"
          >
            <Users className="h-4 w-4 text-electric-soft" />
            <span>JOIN GAME</span>
          </button>
        </motion.div>

        {/* Short Rules Presentation (3 iconic scenarios) */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.36 }}
          className="mt-16 w-full"
        >
          <div className="mb-4 flex items-center justify-center gap-3">
            <span className="h-px w-8 bg-white/10" />
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.3em] text-zinc-500">
              Les règles en 10 secondes
            </span>
            <span className="h-px w-8 bg-white/10" />
          </div>

          <div className="grid grid-cols-1 gap-3 text-left sm:grid-cols-3 sm:gap-4">
            {/* Rule 1 */}
            <button
              type="button"
              onClick={onOpenRules}
              className="glass group rounded-2xl p-5 text-left transition duration-300 hover:border-red-500/35 hover:bg-red-500/[0.04]"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-red-400">
                  01 · Unanimité
                </span>
                <ShieldCheck className="h-4 w-4 text-crimson/80 transition group-hover:scale-110" />
              </div>
              <h3 className="mt-3 font-display text-base font-semibold text-white">
                Tout le monde RED
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                Tous les joueurs <span className="text-red-300">RED</span> survivent. La méfiance
                partagée sauve tout le groupe… sans honneur.
              </p>
            </button>

            {/* Rule 2 */}
            <button
              type="button"
              onClick={onOpenRules}
              className="glass group rounded-2xl p-5 text-left transition duration-300 hover:border-blue-500/40 hover:bg-blue-500/[0.06]"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-blue-400">
                  02 · Confiance
                </span>
                <Sparkles className="h-4 w-4 text-electric-soft transition group-hover:scale-110" />
              </div>
              <h3 className="mt-3 font-display text-base font-semibold text-white">
                Majorité BLUE
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                <span className="text-blue-300">Victoire collective.</span> Tous les joueurs
                survivent, quel que soit leur choix.
              </p>
            </button>

            {/* Rule 3 */}
            <button
              type="button"
              onClick={onOpenRules}
              className="glass group rounded-2xl p-5 text-left transition duration-300 hover:border-white/20 hover:bg-white/[0.04]"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-zinc-400">
                  03 · Trahison
                </span>
                <Skull className="h-4 w-4 text-crimson transition group-hover:scale-110" />
              </div>
              <h3 className="mt-3 font-display text-base font-semibold text-white">
                Majorité RED + BLUE
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                Les <span className="text-red-300">RED</span> survivent. Tous ceux qui ont choisi{' '}
                <span className="text-blue-300">BLUE</span> sont éliminés.
              </p>
            </button>
          </div>
        </motion.section>
      </div>
    </main>
  );
}
