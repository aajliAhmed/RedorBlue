import { AnimatePresence, motion } from 'framer-motion';
import { ShieldCheck, Skull, Sparkles, X, Clock } from 'lucide-react';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export function RulesModal({ open, onClose }: RulesModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-md"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Règles du jeu"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="glass-strong relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-zinc-500">
                  Protocole de survie
                </p>
                <h2 className="mt-0.5 font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                  Les 3 issues possibles
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-zinc-400 sm:text-sm">
              Entre <span className="font-semibold text-zinc-200">5 et 21 joueurs</span> votent
              secrètement chaque manche entre{' '}
              <span className="font-semibold text-crimson">RED</span> et{' '}
              <span className="font-semibold text-electric">BLUE</span>. Une fois validé, le vote est
              définitif. Tous les votes sont révélés simultanément.
            </p>

            <div className="mt-4 space-y-2.5">
              {/* Scenario 1 */}
              <div className="relative overflow-hidden rounded-2xl border border-red-500/20 bg-red-500/[0.04] p-3.5 sm:p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 text-crimson">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-red-500/30 bg-red-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-red-300">
                        Scénario 01
                      </span>
                      <h3 className="font-display text-sm font-semibold text-white sm:text-base">
                        Tous les joueurs choisissent RED
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
                      Tous les joueurs <span className="font-semibold text-crimson">RED</span>{' '}
                      survivent. (Aucun joueur BLUE n'est éliminé puisqu'il n'y en a aucun.)
                    </p>
                  </div>
                </div>
              </div>

              {/* Scenario 2 */}
              <div className="relative overflow-hidden rounded-2xl border border-blue-500/25 bg-blue-500/[0.06] p-3.5 sm:p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-500/35 bg-blue-500/15 text-electric-soft">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-blue-500/35 bg-blue-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-300">
                        Scénario 02
                      </span>
                      <h3 className="font-display text-sm font-semibold text-white sm:text-base">
                        La majorité choisit BLUE (&gt; 50%)
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-zinc-300 sm:text-sm">
                      <strong className="text-white">Victoire collective :</strong> tous les joueurs
                      qui ont voté survivent, <span className="underline decoration-blue-400/50">indépendamment de leur choix</span> (RED ou BLUE).
                    </p>
                  </div>
                </div>
              </div>

              {/* Scenario 3 */}
              <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-r from-red-500/[0.07] via-zinc-900/60 to-blue-500/[0.05] p-3.5 sm:p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-zinc-200">
                    <Skull className="h-4 w-4 text-crimson" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-300">
                        Scénario 03
                      </span>
                      <h3 className="font-display text-sm font-semibold text-white sm:text-base">
                        Majorité RED (ou égalité) avec au moins 1 BLUE
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
                      Tous les joueurs <span className="font-semibold text-crimson">RED</span>{' '}
                      survivent. Tous les joueurs{' '}
                      <span className="font-semibold text-electric">BLUE</span> sont{' '}
                      <span className="font-semibold text-red-400">éliminés</span>.
                    </p>
                  </div>
                </div>
              </div>

              {/* Timeout rule */}
              <div className="flex items-center gap-2.5 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-xs text-zinc-400">
                <Clock className="h-3.5 w-3.5 shrink-0 text-amber-400/90" />
                <span>
                  Tout joueur qui ne vote pas avant la fin du compte à rebours est éliminé pour
                  abstention.
                </span>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-white px-6 py-2 font-display text-xs font-bold uppercase tracking-[0.18em] text-zinc-950 transition hover:bg-zinc-200"
              >
                Compris
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
