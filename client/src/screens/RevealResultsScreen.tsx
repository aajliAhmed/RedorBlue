import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Flag, ShieldCheck, Skull, Sparkles, Clock } from 'lucide-react';
import type { GameStateSnapshot } from '../types';
import { cn } from '../lib/utils';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { sound } from '../lib/sound';

interface RevealResultsScreenProps {
  state: GameStateSnapshot;
  myPlayerId: string;
  onNextRound: () => void;
  onEndGame: () => void;
}

export function RevealResultsScreen({
  state,
  myPlayerId,
  onNextRound,
  onEndGame,
}: RevealResultsScreenProps) {
  const result = state.latestResult;
  const isRevealPhase = state.phase === 'REVEAL';
  const [revealStage, setRevealStage] = useState<0 | 1 | 2>(isRevealPhase ? 0 : 2);
  const soundPlayedRoundRef = useRef<number>(-1);

  const me = state.players.find((p) => p.id === myPlayerId);
  const isHost = Boolean(me?.isHost);
  const myOutcome = result?.allOutcomes.find((o) => o.playerId === myPlayerId);

  useEffect(() => {
    if (!result) return;
    if (isRevealPhase) {
      setRevealStage(0);
      const t1 = window.setTimeout(() => setRevealStage(1), 1100);
      const t2 = window.setTimeout(() => {
        setRevealStage(2);
        if (soundPlayedRoundRef.current !== result.roundNumber) {
          soundPlayedRoundRef.current = result.roundNumber;
          sound.playReveal(result.scenario);
        }
      }, 2150);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    } else {
      setRevealStage(2);
    }
  }, [isRevealPhase, result]);

  if (!result) return null;

  const willEndNext =
    result.totalAliveAfter <= 1 ||
    (state.settings.maxRounds > 0 && state.currentRound >= state.settings.maxRounds);

  const scenarioStyles = {
    COLLECTIVE_VICTORY: {
      badge: 'VICTOIRE COLLECTIVE',
      accentText: 'text-electric-soft',
      border: 'border-blue-500/40',
      glow: 'shadow-[0_0_90px_-20px_rgba(59,130,246,0.55)]',
      icon: Sparkles,
    },
    UNANIMOUS_RED: {
      badge: 'UNANIMITÉ ROUGE',
      accentText: 'text-red-300',
      border: 'border-red-500/35',
      glow: 'shadow-[0_0_90px_-25px_rgba(239,68,68,0.45)]',
      icon: ShieldCheck,
    },
    RED_MAJORITY_KILL: {
      badge: 'MAJORITÉ ROUGE',
      accentText: 'text-crimson',
      border: 'border-red-500/45',
      glow: 'shadow-[0_0_90px_-20px_rgba(239,68,68,0.6)]',
      icon: Skull,
    },
    ALL_TIMEOUT: {
      badge: 'SILENCE TOTAL',
      accentText: 'text-amber-300',
      border: 'border-amber-500/35',
      glow: 'shadow-[0_0_80px_-25px_rgba(245,158,11,0.4)]',
      icon: Clock,
    },
  }[result.scenario];

  const ScenarioIcon = scenarioStyles.icon;

  return (
    <main className="relative z-10 mx-auto flex min-h-[calc(100vh-80px)] w-full max-w-6xl flex-col px-4 pb-28 pt-2 sm:px-6 lg:px-8">
      <AnimatePresence mode="wait">
        {revealStage < 2 ? (
          /* Dramatic Simultaneous Reveal Prelude */
          <motion.div
            key="reveal-prelude"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.04 }}
            className="flex flex-1 flex-col items-center justify-center py-20 text-center"
          >
            {revealStage === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.45 }}
              >
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.42em] text-zinc-500">
                  Manche {String(result.roundNumber).padStart(2, '0')} · Votes verrouillés
                </p>
                <h1 className="mt-4 font-display text-4xl font-bold tracking-[0.18em] text-white sm:text-6xl">
                  RÉVÉLATION
                </h1>
                <div className="mx-auto mt-8 flex h-1 w-64 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    initial={{ x: '-100%' }}
                    animate={{ x: '100%' }}
                    transition={{ duration: 1.05, ease: 'easeInOut' }}
                    className="h-full w-full bg-gradient-to-r from-crimson via-white to-electric"
                  />
                </div>
              </motion.div>
            ) : (
              /* Animated Tension Split Beam */
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-3xl px-4"
              >
                <div className="mb-6 flex items-center justify-between font-display text-5xl font-bold tabular-nums sm:text-7xl">
                  <span className="text-crimson text-glow-red">{result.redPercent}%</span>
                  <span className="text-electric text-glow-blue">{result.bluePercent}%</span>
                </div>
                <div className="flex h-6 w-full overflow-hidden rounded-full border border-white/15 bg-zinc-900">
                  <motion.div
                    initial={{ width: '0%' }}
                    animate={{ width: `${result.redPercent}%` }}
                    transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full bg-gradient-to-r from-red-700 to-crimson shadow-[0_0_24px_rgba(239,68,68,0.8)]"
                  />
                  {result.abstainPercent > 0 && (
                    <motion.div
                      initial={{ width: '0%' }}
                      animate={{ width: `${result.abstainPercent}%` }}
                      transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full bg-zinc-600"
                    />
                  )}
                  <motion.div
                    initial={{ width: '0%' }}
                    animate={{ width: `${result.bluePercent}%` }}
                    transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full bg-gradient-to-l from-blue-700 to-electric shadow-[0_0_24px_rgba(59,130,246,0.8)]"
                  />
                </div>
              </motion.div>
            )}
          </motion.div>
        ) : (
          /* Full Results Display */
          <motion.div
            key="results-full"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col gap-6"
          >
            {/* Outcome Hero Banner */}
            <section
              className={cn(
                'glass-strong relative overflow-hidden rounded-3xl border p-6 text-center sm:p-10',
                scenarioStyles.border,
                scenarioStyles.glow
              )}
            >
              <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1">
                <ScenarioIcon className={cn('h-3.5 w-3.5', scenarioStyles.accentText)} />
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-zinc-300">
                  Manche {String(result.roundNumber).padStart(2, '0')} · {scenarioStyles.badge}
                </span>
              </div>

              <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
                {result.title}
              </h1>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-base">
                {result.message}
              </p>

              {/* Personal Status Badge */}
              {myOutcome && (
                <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-zinc-950/60 px-4 py-1.5 text-xs font-semibold">
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full',
                      myOutcome.survived ? 'bg-emerald-400' : 'bg-crimson'
                    )}
                  />
                  <span className={myOutcome.survived ? 'text-emerald-300' : 'text-red-300'}>
                    {myOutcome.survived
                      ? 'VOUS AVEZ SURVÉCU'
                      : myOutcome.timedOut
                      ? 'ÉLIMINÉ (ABSTENTION)'
                      : 'VOUS AVEZ ÉTÉ ÉLIMINÉ'}
                  </span>
                </div>
              )}

              {/* Split Percentage & Vote Count Meter */}
              <div className="mx-auto mt-8 max-w-3xl">
                <div className="mb-3 grid grid-cols-3 items-end gap-2">
                  <div className="text-left">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-red-400">
                      RED
                    </p>
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-3xl font-bold tabular-nums text-crimson sm:text-5xl">
                        {result.redPercent}%
                      </span>
                      <span className="font-mono text-xs text-zinc-400 sm:text-sm">
                        ({result.redCount})
                      </span>
                    </div>
                  </div>

                  <div className="text-center">
                    {result.abstainCount > 0 && (
                      <p className="font-mono text-[11px] text-zinc-500">
                        {result.abstainCount} abst.
                      </p>
                    )}
                  </div>

                  <div className="text-right">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-blue-400">
                      BLUE
                    </p>
                    <div className="flex items-baseline justify-end gap-2">
                      <span className="font-mono text-xs text-zinc-400 sm:text-sm">
                        ({result.blueCount})
                      </span>
                      <span className="font-display text-3xl font-bold tabular-nums text-electric sm:text-5xl">
                        {result.bluePercent}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex h-4 w-full overflow-hidden rounded-full border border-white/10 bg-zinc-900">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${result.redPercent}%` }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full bg-gradient-to-r from-red-700 to-crimson"
                  />
                  {result.abstainPercent > 0 && (
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${result.abstainPercent}%` }}
                      transition={{ duration: 0.7 }}
                      className="h-full bg-zinc-600"
                    />
                  )}
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${result.bluePercent}%` }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full bg-gradient-to-l from-blue-700 to-electric"
                  />
                </div>
              </div>
            </section>

            {/* Survivors & Eliminated Lists */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Survivors */}
              <section className="glass rounded-3xl p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-emerald-300">
                      Survivants
                    </h2>
                  </div>
                  <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-300">
                    {result.survivors.length}
                  </span>
                </div>

                {result.survivors.length === 0 ? (
                  <p className="py-6 text-center text-sm text-zinc-500">Aucun survivant…</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {result.survivors.map((p, idx) => (
                      <motion.div
                        key={p.playerId}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.04 }}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <PlayerAvatar
                            name={p.name}
                            colorIndex={p.colorIndex}
                            size="sm"
                            ring={p.choice === 'RED' ? 'red' : 'blue'}
                          />
                          <span className="truncate text-sm font-medium text-white">{p.name}</span>
                        </div>
                        <span
                          className={cn(
                            'shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider',
                            p.choice === 'RED'
                              ? 'bg-red-500/15 text-red-300 border border-red-500/30'
                              : 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                          )}
                        >
                          {p.choice}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                )}
              </section>

              {/* Eliminated */}
              <section className="glass rounded-3xl p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Skull className="h-4 w-4 text-crimson" />
                    <h2 className="font-display text-sm font-bold uppercase tracking-[0.18em] text-red-300">
                      Éliminés cette manche
                    </h2>
                  </div>
                  <span className="rounded-full border border-red-500/25 bg-red-500/10 px-2.5 py-0.5 font-mono text-xs font-bold text-red-300">
                    {result.eliminated.length}
                  </span>
                </div>

                {result.eliminated.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-500/20 bg-emerald-500/[0.02] py-8 text-center">
                    <Sparkles className="h-6 w-6 text-emerald-400/70" />
                    <p className="mt-2 text-sm font-medium text-emerald-200/90">
                      Aucune élimination lors de cette manche.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {result.eliminated.map((p, idx) => (
                      <motion.div
                        key={p.playerId}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-red-500/20 bg-red-500/[0.04] px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <PlayerAvatar
                            name={p.name}
                            colorIndex={p.colorIndex}
                            size="sm"
                            ring="dead"
                          />
                          <span className="truncate text-sm font-medium text-zinc-400 line-through decoration-red-500/60">
                            {p.name}
                          </span>
                        </div>
                        <span
                          className={cn(
                            'shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider',
                            p.timedOut
                              ? 'border border-amber-500/30 bg-amber-500/10 text-amber-300'
                              : p.choice === 'BLUE'
                              ? 'border border-blue-500/30 bg-blue-500/15 text-blue-300'
                              : 'border border-red-500/30 bg-red-500/15 text-red-300'
                          )}
                        >
                          {p.timedOut ? 'TIMEOUT' : p.choice}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Host Controls */}
      {state.phase === 'RESULTS' && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[#09090B]/85 px-4 py-4 backdrop-blur-xl sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center justify-center gap-2 text-xs text-zinc-400 sm:justify-start">
              <span>Survivants restants :</span>
              <span className="font-mono font-bold text-white">
                {result.totalAliveAfter} / {state.players.length}
              </span>
            </div>

            {isHost ? (
              <div className="flex items-center gap-3">
                {!willEndNext && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onEndGame();
                    }}
                    className="flex items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5 text-xs font-medium text-zinc-300 transition hover:border-red-500/35 hover:text-red-300"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>Clôturer</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    onNextRound();
                  }}
                  className={cn(
                    'flex flex-1 items-center justify-center gap-2.5 rounded-2xl px-8 py-3.5 font-display text-sm font-bold uppercase tracking-[0.2em] text-white transition sm:flex-initial',
                    willEndNext
                      ? 'bg-gradient-to-r from-electric to-emerald-500 shadow-[0_12px_36px_-10px_rgba(59,130,246,0.65)] hover:brightness-110'
                      : 'bg-gradient-to-r from-crimson via-red-600 to-electric shadow-[0_12px_36px_-10px_rgba(239,68,68,0.55)] hover:brightness-110'
                  )}
                >
                  <span>{willEndNext ? 'VOIR LE BILAN FINAL' : 'NEXT ROUND'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-5 py-3 text-xs text-zinc-400">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-electric" />
                <span>
                  {willEndNext
                    ? "En attente du bilan final par l'hôte…"
                    : "En attente de la manche suivante…"}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
