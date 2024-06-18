import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Hash, Loader2, Timer, Layers, User, X } from 'lucide-react';
import { GAME_CONSTANTS, type GameSettings } from '../types';
import { cn } from '../lib/utils';

interface JoinCreateModalProps {
  mode: 'create' | 'join' | null;
  initialCode?: string;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onCreate: (playerName: string, settings: GameSettings) => void;
  onJoin: (code: string, playerName: string) => void;
}

export function JoinCreateModal({
  mode,
  initialCode = '',
  loading,
  error,
  onClose,
  onCreate,
  onJoin,
}: JoinCreateModalProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState(initialCode);
  const [roundDurationSec, setRoundDurationSec] = useState<number>(
    GAME_CONSTANTS.DEFAULT_ROUND_DURATION_SEC
  );
  const [maxRounds, setMaxRounds] = useState<number>(GAME_CONSTANTS.DEFAULT_MAX_ROUNDS);

  useEffect(() => {
    if (initialCode) setCode(initialCode.toUpperCase());
  }, [initialCode]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!mode || loading) return;
    if (mode === 'create') {
      onCreate(name.trim(), { roundDurationSec, maxRounds });
    } else {
      onJoin(code.trim().toUpperCase(), name.trim());
    }
  };

  return (
    <AnimatePresence>
      {mode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-md"
          />

          <motion.form
            role="dialog"
            aria-modal="true"
            onSubmit={handleSubmit}
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="glass-strong relative z-10 w-full max-w-md overflow-hidden rounded-3xl p-6 shadow-2xl sm:p-8"
          >
            {/* Top accent gradient line */}
            <div
              className={cn(
                'absolute inset-x-0 top-0 h-[2px]',
                mode === 'create'
                  ? 'bg-gradient-to-r from-transparent via-crimson to-transparent'
                  : 'bg-gradient-to-r from-transparent via-electric to-transparent'
              )}
            />

            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-zinc-500">
                  {mode === 'create' ? 'Nouvelle salle privée' : 'Rejoindre une salle'}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-white">
                  {mode === 'create' ? 'CREATE GAME' : 'JOIN GAME'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 space-y-5">
              {/* Player Name */}
              <div>
                <label className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-zinc-400">
                  <User className="h-3.5 w-3.5" />
                  Votre pseudo
                </label>
                <input
                  type="text"
                  autoFocus
                  maxLength={GAME_CONSTANTS.MAX_NAME_LENGTH}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex. Nova, Shadow, Alex..."
                  className="w-full rounded-2xl border border-white/10 bg-zinc-950/70 px-4 py-3.5 text-sm text-white placeholder-zinc-600 outline-none transition focus:border-white/30 focus:ring-2 focus:ring-white/10"
                />
              </div>

              {/* Room Code (Join mode) */}
              {mode === 'join' && (
                <div>
                  <label className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-zinc-400">
                    <Hash className="h-3.5 w-3.5" />
                    Code de la salle
                  </label>
                  <input
                    type="text"
                    maxLength={8}
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    placeholder="EX: AB12CD"
                    className="w-full rounded-2xl border border-white/10 bg-zinc-950/70 px-4 py-3.5 text-center font-mono text-xl font-bold tracking-[0.3em] text-white placeholder-zinc-700 outline-none transition focus:border-blue-500/60 focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              )}

              {/* Settings (Create mode) */}
              {mode === 'create' && (
                <div className="space-y-4 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
                  <div>
                    <label className="mb-2.5 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-400">
                      <Timer className="h-3.5 w-3.5" />
                      Temps de vote par manche
                    </label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {GAME_CONSTANTS.ALLOWED_ROUND_DURATIONS.map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setRoundDurationSec(sec)}
                          className={cn(
                            'rounded-xl border py-2 font-mono text-xs font-semibold transition',
                            roundDurationSec === sec
                              ? 'border-crimson/60 bg-crimson/20 text-white shadow-[0_0_18px_-6px_rgba(239,68,68,0.8)]'
                              : 'border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:text-zinc-200'
                          )}
                        >
                          {sec}s
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2.5 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-400">
                      <Layers className="h-3.5 w-3.5" />
                      Nombre de manches
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {GAME_CONSTANTS.ALLOWED_MAX_ROUNDS.map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setMaxRounds(r)}
                          className={cn(
                            'rounded-xl border py-2 font-mono text-xs font-semibold transition',
                            maxRounds === r
                              ? 'border-electric/60 bg-electric/20 text-white shadow-[0_0_18px_-6px_rgba(59,130,246,0.8)]'
                              : 'border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:text-zinc-200'
                          )}
                        >
                          {r === 0 ? '∞' : `${r} M.`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300"
                >
                  {error}
                </motion.p>
              )}

              <button
                type="submit"
                disabled={loading || name.trim().length < 2 || (mode === 'join' && code.trim().length < 4)}
                className={cn(
                  'group flex w-full items-center justify-center gap-2.5 rounded-2xl py-3.5 font-display text-sm font-bold uppercase tracking-[0.18em] text-white transition disabled:cursor-not-allowed disabled:opacity-40',
                  mode === 'create'
                    ? 'bg-crimson hover:bg-red-500 shadow-[0_12px_36px_-10px_rgba(239,68,68,0.7)]'
                    : 'bg-electric hover:bg-blue-500 shadow-[0_12px_36px_-10px_rgba(59,130,246,0.7)]'
                )}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span>{mode === 'create' ? 'Créer la salle' : 'Rejoindre'}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}
