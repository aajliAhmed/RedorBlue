import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  Home,
  RotateCcw,
  ShieldCheck,
  Skull,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { GameStateSnapshot } from '../types';
import { cn, formatEndReason } from '../lib/utils';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { sound } from '../lib/sound';

interface EndScreenProps {
  state: GameStateSnapshot;
  myPlayerId: string;
  onRestart: () => void;
  onLeave: () => void;
}

export function EndScreen({ state, myPlayerId, onRestart, onLeave }: EndScreenProps) {
  const [expandedRound, setExpandedRound] = useState<number | null>(
    state.history[state.history.length - 1]?.roundNumber ?? null
  );

  const me = state.players.find((p) => p.id === myPlayerId);
  const isHost = Boolean(me?.isHost);
  const survivors = state.players.filter((p) => p.isAlive);
  const eliminated = state.players.filter((p) => !p.isAlive);
  const collectiveVictories = state.history.filter(
    (r) => r.scenario === 'COLLECTIVE_VICTORY'
  ).length;
  const endInfo = formatEndReason(state.endReason);

  useEffect(() => {
    if (survivors.length > 0 && me?.isAlive) {
      sound.playVictory();
    }
  }, [me?.isAlive, survivors.length]);

  return (
    <main className="relative z-10 mx-auto flex min-h-[calc(100vh-80px)] w-full max-w-6xl flex-col gap-6 px-4 pb-28 pt-4 sm:px-6 lg:px-8">
      {/* Finale Hero */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong relative overflow-hidden rounded-3xl border border-white/15 p-8 text-center sm:p-12"
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-crimson via-white/60 to-electric" />

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-gradient-to-br from-blue-500/20 to-red-500/20 text-white shadow-xl">
          {survivors.length === 0 ? (
            <Skull className="h-8 w-8 text-crimson" />
          ) : (
            <Trophy className="h-8 w-8 text-amber-300" />
          )}
        </div>

        <p className="mt-5 font-mono text-[11px] font-semibold uppercase tracking-[0.34em] text-zinc-500">
          Expérience terminée · Salle {state.code}
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-white sm:text-6xl">
          {endInfo.title}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-zinc-400 sm:text-base">
          {endInfo.subtitle}
        </p>

        {/* Key Stats */}
        <div className="mx-auto mt-8 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              Manches
            </p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums text-white">
              {state.history.length}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-emerald-400/80">
              Survivants
            </p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums text-emerald-300">
              {survivors.length}
            </p>
          </div>
          <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.04] p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-red-400/80">
              Éliminés
            </p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums text-crimson">
              {eliminated.length}
            </p>
          </div>
          <div className="rounded-2xl border border-blue-500/20 bg-blue-500/[0.04] p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-blue-400/80">
              Victoires coll.
            </p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums text-electric-soft">
              {collectiveVictories}
            </p>
          </div>
        </div>
      </motion.section>

      {/* Survivors Showcase */}
      {survivors.length > 0 && (
        <section className="glass rounded-3xl p-6">
          <div className="mb-4 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.2em] text-emerald-300">
              Survivants finaux ({survivors.length})
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            {survivors.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] px-4 py-2.5"
              >
                <PlayerAvatar name={p.name} colorIndex={p.colorIndex} size="sm" ring="ready" />
                <span className="font-display text-sm font-semibold text-white">{p.name}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Round-by-Round History */}
      <section className="glass rounded-3xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.2em] text-zinc-300">
            Historique des résultats
          </h2>
          <span className="font-mono text-xs text-zinc-500">
            {state.history.length} manche{state.history.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="space-y-3">
          {state.history.map((round) => {
            const isOpen = expandedRound === round.roundNumber;
            return (
              <div
                key={round.roundNumber}
                className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02]"
              >
                <button
                  type="button"
                  onClick={() => setExpandedRound(isOpen ? null : round.roundNumber)}
                  className="flex w-full flex-col gap-3 p-4 text-left transition hover:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-zinc-500">
                      M{String(round.roundNumber).padStart(2, '0')}
                    </span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider',
                        round.scenario === 'COLLECTIVE_VICTORY'
                          ? 'border-blue-500/35 bg-blue-500/15 text-blue-300'
                          : round.scenario === 'UNANIMOUS_RED'
                          ? 'border-red-500/30 bg-red-500/10 text-red-300'
                          : 'border-red-500/40 bg-red-500/15 text-crimson'
                      )}
                    >
                      {round.scenario === 'COLLECTIVE_VICTORY' && (
                        <Sparkles className="h-3 w-3" />
                      )}
                      {round.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className="font-bold text-crimson">{round.redCount} R</span>
                      <div className="flex h-2 w-24 overflow-hidden rounded-full bg-zinc-800">
                        <div
                          style={{ width: `${round.redPercent}%` }}
                          className="h-full bg-crimson"
                        />
                        <div
                          style={{ width: `${round.bluePercent}%` }}
                          className="h-full bg-electric"
                        />
                      </div>
                      <span className="font-bold text-electric-soft">{round.blueCount} B</span>
                    </div>

                    <span className="hidden font-mono text-[11px] text-zinc-500 sm:inline">
                      -{round.eliminated.length} élim.
                    </span>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 text-zinc-500 transition-transform',
                        isOpen && 'rotate-180'
                      )}
                    />
                  </div>
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden border-t border-white/[0.06]"
                    >
                      <div className="p-4">
                        <p className="mb-3 text-xs text-zinc-400">{round.message}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {round.allOutcomes.map((o) => (
                            <span
                              key={o.playerId}
                              className={cn(
                                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px]',
                                o.survived
                                  ? 'border-white/10 bg-white/[0.03] text-zinc-200'
                                  : 'border-red-500/25 bg-red-500/10 text-red-300/80 line-through'
                              )}
                            >
                              <span
                                className={cn(
                                  'h-1.5 w-1.5 rounded-full',
                                  o.timedOut
                                    ? 'bg-amber-400'
                                    : o.choice === 'RED'
                                    ? 'bg-crimson'
                                    : 'bg-electric'
                                )}
                              />
                              <span>{o.name}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[#09090B]/85 px-4 py-4 backdrop-blur-xl sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onLeave}
            className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-zinc-300 transition hover:border-white/25 hover:text-white"
          >
            <Home className="h-4 w-4" />
            <span>Accueil</span>
          </button>

          {isHost ? (
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onRestart();
              }}
              className="flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-crimson via-red-600 to-electric px-8 py-3.5 font-display text-sm font-bold uppercase tracking-[0.2em] text-white shadow-[0_12px_40px_-10px_rgba(59,130,246,0.55)] transition hover:brightness-110"
            >
              <RotateCcw className="h-4 w-4" />
              <span>RECOMMENCER</span>
            </button>
          ) : (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-5 py-3 text-xs text-zinc-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-electric" />
              <span>En attente que l&apos;hôte relance une partie…</span>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
