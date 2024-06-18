import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Lock, Skull, Shield, Handshake } from 'lucide-react';
import type { GameStateSnapshot, VoteChoice } from '../types';
import { cn } from '../lib/utils';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { sound } from '../lib/sound';

interface VotingScreenProps {
  state: GameStateSnapshot;
  myPlayerId: string;
  serverOffsetMs: number;
  submittingVote: boolean;
  onSubmitVote: (choice: VoteChoice) => void;
  onHoverChoice: (choice: VoteChoice | null) => void;
  onUrgencyChange: (urgent: boolean) => void;
}

export function VotingScreen({
  state,
  myPlayerId,
  serverOffsetMs,
  submittingVote,
  onSubmitVote,
  onHoverChoice,
  onUrgencyChange,
}: VotingScreenProps) {
  const [selected, setSelected] = useState<VoteChoice | null>(null);
  const [hideMyVote, setHideMyVote] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(state.settings.roundDurationSec);
  const [progress, setProgress] = useState(1);
  const lastTickRef = useRef<number>(-1);

  const me = state.players.find((p) => p.id === myPlayerId);
  const isAlive = Boolean(me?.isAlive);
  const lockedChoice = state.myVote;
  const hasLocked = Boolean(lockedChoice);
  const alivePlayers = state.players.filter((p) => p.isAlive);
  const eliminatedPlayers = state.players.filter((p) => !p.isAlive);

  // Reset local selection on new round
  useEffect(() => {
    setSelected(null);
    setHideMyVote(false);
    lastTickRef.current = -1;
  }, [state.currentRound]);

  // High-precision server-synced timer
  useEffect(() => {
    const endsAt = state.phaseEndsAt;
    const totalMs = state.settings.roundDurationSec * 1000;
    if (!endsAt) return;

    const update = () => {
      const now = Date.now() + serverOffsetMs;
      const remainMs = Math.max(0, endsAt - now);
      const sec = Math.ceil(remainMs / 1000);
      setSecondsLeft(sec);
      setProgress(Math.min(1, remainMs / totalMs));

      const urgent = sec <= 10 && sec > 0;
      onUrgencyChange(urgent);

      if (sec <= 5 && sec > 0 && lastTickRef.current !== sec) {
        lastTickRef.current = sec;
        sound.playTick(true);
      } else if (sec <= 10 && sec > 5 && lastTickRef.current !== sec) {
        lastTickRef.current = sec;
        sound.playTick(false);
      }
    };

    update();
    const id = window.setInterval(update, 80);
    return () => {
      window.clearInterval(id);
      onUrgencyChange(false);
    };
  }, [state.phaseEndsAt, state.settings.roundDurationSec, serverOffsetMs, onUrgencyChange]);

  const isUrgent = secondsLeft <= 10;
  const isCritical = secondsLeft <= 5;

  const handleConfirm = (choice: VoteChoice) => {
    if (!isAlive || hasLocked || submittingVote || secondsLeft <= 0) return;
    sound.unlock();
    onSubmitVote(choice);
  };

  return (
    <main className="relative z-10 mx-auto flex min-h-[calc(100vh-80px)] w-full max-w-6xl flex-col justify-between px-4 pb-6 pt-1 sm:px-6 lg:px-8">
      {/* Top Round & Timer HUD */}
      <div className="flex flex-col items-center gap-4">
        <div className="flex w-full items-center justify-between gap-3">
          {/* Round Pill */}
          <div className="glass flex items-center gap-2.5 rounded-full px-4 py-2">
            <span className="h-2 w-2 rounded-full bg-white/80 animate-pulse" />
            <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-zinc-200">
              Manche {String(state.currentRound).padStart(2, '0')}
              {state.settings.maxRounds > 0 && (
                <span className="text-zinc-500"> / {String(state.settings.maxRounds).padStart(2, '0')}</span>
              )}
            </span>
          </div>

          {/* Vote Count Status (NO choices leaked) */}
          <div className="glass flex items-center gap-2.5 rounded-full px-4 py-2">
            <Lock className="h-3.5 w-3.5 text-zinc-400" />
            <span className="font-mono text-xs font-bold tabular-nums text-white">
              {state.votedCount} / {state.aliveCount}
            </span>
            <span className="hidden text-[11px] text-zinc-400 sm:inline">ont voté</span>
          </div>
        </div>

        {/* Countdown Display + Tension Bar */}
        <div className="flex w-full max-w-xl flex-col items-center">
          <motion.div
            animate={
              isCritical
                ? { scale: [1, 1.08, 1] }
                : { scale: 1 }
            }
            transition={{ duration: 0.6, repeat: isCritical ? Infinity : 0 }}
            className={cn(
              'font-display text-6xl font-bold leading-none tabular-nums tracking-tight sm:text-7xl transition-colors',
              isCritical
                ? 'text-crimson text-glow-red'
                : isUrgent
                ? 'text-amber-300'
                : 'text-white'
            )}
          >
            {String(secondsLeft).padStart(2, '0')}
            <span className="ml-1 text-2xl font-light text-zinc-500">s</span>
          </motion.div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
            <motion.div
              className={cn(
                'h-full rounded-full transition-colors duration-300',
                isCritical
                  ? 'bg-crimson shadow-[0_0_16px_rgba(239,68,68,0.9)]'
                  : isUrgent
                  ? 'bg-amber-400'
                  : 'bg-gradient-to-r from-crimson via-zinc-200 to-electric'
              )}
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Center Stage */}
      <div className="my-6 flex flex-1 flex-col items-center justify-center">
        {!isAlive ? (
          /* Eliminated Spectator View */
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass flex w-full max-w-xl flex-col items-center rounded-3xl border border-red-500/20 px-8 py-12 text-center"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 text-crimson">
              <Skull className="h-8 w-8" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold tracking-[0.14em] text-red-300 sm:text-3xl">
              VOUS ÊTES ÉLIMINÉ
            </h2>
            <p className="mt-2 max-w-sm text-sm text-zinc-400">
              Éliminé à la manche {me?.eliminatedRound}. Vous assistez en silence aux décisions des
              survivants.
            </p>
            <div className="mt-6 flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs text-zinc-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-400" />
              <span>Révélation dans {secondsLeft}s…</span>
            </div>
          </motion.div>
        ) : hasLocked ? (
          /* Vote Locked & Irreversible State */
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'glass-strong relative flex w-full max-w-xl flex-col items-center overflow-hidden rounded-3xl px-8 py-12 text-center',
              !hideMyVote && lockedChoice === 'RED' && 'border-red-500/40 shadow-[0_0_80px_-25px_rgba(239,68,68,0.6)]',
              !hideMyVote && lockedChoice === 'BLUE' && 'border-blue-500/40 shadow-[0_0_80px_-25px_rgba(59,130,246,0.6)]'
            )}
          >
            <div
              className={cn(
                'flex h-16 w-16 items-center justify-center rounded-full border',
                !hideMyVote && lockedChoice === 'RED'
                  ? 'border-red-500/50 bg-red-500/15 text-crimson'
                  : !hideMyVote && lockedChoice === 'BLUE'
                  ? 'border-blue-500/50 bg-blue-500/15 text-electric-soft'
                  : 'border-white/15 bg-white/[0.05] text-zinc-300'
              )}
            >
              <Lock className="h-7 w-7" />
            </div>

            <p className="mt-5 font-mono text-[11px] font-semibold uppercase tracking-[0.3em] text-zinc-400">
              Vote verrouillé · Définitif
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {hideMyVote ? '••••••' : lockedChoice}
            </h2>
            <p className="mt-3 max-w-sm text-sm text-zinc-400">
              Votre décision est secrète et ne peut plus être modifiée. En attente des autres
              survivants pour la révélation simultanée…
            </p>

            <button
              type="button"
              onClick={() => setHideMyVote((v) => !v)}
              className="mt-6 flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs text-zinc-300 transition hover:bg-white/10"
            >
              {hideMyVote ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span>{hideMyVote ? 'Afficher mon choix' : 'Masquer mon écran'}</span>
            </button>
          </motion.div>
        ) : (
          /* Two Monumental Interactive Choice Cards */
          <div className="w-full max-w-4xl">
            <p className="mb-5 text-center font-mono text-[11px] font-semibold uppercase tracking-[0.28em] text-zinc-500">
              Sélectionnez puis verrouillez — choix irréversible
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
              {/* RED CARD */}
              <motion.div
                whileHover={{ y: -4 }}
                onMouseEnter={() => onHoverChoice('RED')}
                onMouseLeave={() => onHoverChoice(null)}
                onClick={() => {
                  sound.unlock();
                  sound.playClick();
                  setSelected('RED');
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    sound.unlock();
                    sound.playClick();
                    setSelected('RED');
                  }
                }}
                className={cn(
                  'group relative flex min-h-[220px] cursor-pointer flex-col items-center justify-between overflow-hidden rounded-[2rem] border p-8 text-center transition-all duration-300 sm:min-h-[320px] sm:p-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-crimson',
                  selected === 'RED'
                    ? 'border-crimson bg-gradient-to-b from-red-500/25 via-red-950/50 to-zinc-950/90 shadow-[0_0_70px_-10px_rgba(239,68,68,0.75)]'
                    : selected === 'BLUE'
                    ? 'border-white/[0.06] bg-zinc-950/50 opacity-55 hover:opacity-90'
                    : 'border-red-500/30 bg-gradient-to-b from-red-500/[0.12] via-red-950/25 to-zinc-950/80 animate-glow-red hover:border-red-400/70'
                )}
              >
                <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-crimson/25 blur-3xl transition-transform duration-500 group-hover:scale-125" />

                <div className="relative z-10 flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-red-300">
                  <Shield className="h-3 w-3" />
                  <span>Survie personnelle</span>
                </div>

                <div className="relative z-10 my-4">
                  <span className="font-display text-6xl font-bold tracking-[-0.04em] text-crimson text-glow-red sm:text-7xl">
                    RED
                  </span>
                  <p className="mt-2 max-w-[220px] text-xs leading-relaxed text-zinc-300/90">
                    Protège votre survie si les autres doutent aussi.
                  </p>
                </div>

                <div className="relative z-10 w-full">
                  <AnimatePresence mode="wait">
                    {selected === 'RED' ? (
                      <motion.button
                        key="confirm-red"
                        type="button"
                        disabled={submittingVote}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleConfirm('RED');
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-crimson py-3.5 font-display text-xs font-bold uppercase tracking-[0.22em] text-white shadow-[0_10px_30px_-6px_rgba(239,68,68,0.8)] transition hover:bg-red-500 disabled:opacity-60"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>{submittingVote ? 'Validation…' : 'VERROUILLER RED'}</span>
                      </motion.button>
                    ) : (
                      <motion.div
                        key="hint-red"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="rounded-2xl border border-red-500/20 bg-red-500/[0.06] py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-red-200/80 transition group-hover:border-red-400/50"
                      >
                        Choisir Rouge
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>

              {/* BLUE CARD */}
              <motion.div
                whileHover={{ y: -4 }}
                onMouseEnter={() => onHoverChoice('BLUE')}
                onMouseLeave={() => onHoverChoice(null)}
                onClick={() => {
                  sound.unlock();
                  sound.playClick();
                  setSelected('BLUE');
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    sound.unlock();
                    sound.playClick();
                    setSelected('BLUE');
                  }
                }}
                className={cn(
                  'group relative flex min-h-[220px] cursor-pointer flex-col items-center justify-between overflow-hidden rounded-[2rem] border p-8 text-center transition-all duration-300 sm:min-h-[320px] sm:p-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-electric',
                  selected === 'BLUE'
                    ? 'border-electric bg-gradient-to-b from-blue-500/25 via-blue-950/50 to-zinc-950/90 shadow-[0_0_70px_-10px_rgba(59,130,246,0.75)]'
                    : selected === 'RED'
                    ? 'border-white/[0.06] bg-zinc-950/50 opacity-55 hover:opacity-90'
                    : 'border-blue-500/30 bg-gradient-to-b from-blue-500/[0.12] via-blue-950/25 to-zinc-950/80 animate-glow-blue hover:border-blue-400/70'
                )}
              >
                <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-electric/25 blur-3xl transition-transform duration-500 group-hover:scale-125" />

                <div className="relative z-10 flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-blue-300">
                  <Handshake className="h-3 w-3" />
                  <span>Confiance collective</span>
                </div>

                <div className="relative z-10 my-4">
                  <span className="font-display text-6xl font-bold tracking-[-0.04em] text-electric text-glow-blue sm:text-7xl">
                    BLUE
                  </span>
                  <p className="mt-2 max-w-[220px] text-xs leading-relaxed text-zinc-300/90">
                    Si la majorité choisit Bleu, tout le monde survit.
                  </p>
                </div>

                <div className="relative z-10 w-full">
                  <AnimatePresence mode="wait">
                    {selected === 'BLUE' ? (
                      <motion.button
                        key="confirm-blue"
                        type="button"
                        disabled={submittingVote}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleConfirm('BLUE');
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-electric py-3.5 font-display text-xs font-bold uppercase tracking-[0.22em] text-white shadow-[0_10px_30px_-6px_rgba(59,130,246,0.8)] transition hover:bg-blue-500 disabled:opacity-60"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>{submittingVote ? 'Validation…' : 'VERROUILLER BLUE'}</span>
                      </motion.button>
                    ) : (
                      <motion.div
                        key="hint-blue"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="rounded-2xl border border-blue-500/20 bg-blue-500/[0.06] py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-blue-200/80 transition group-hover:border-blue-400/50"
                      >
                        Choisir Bleu
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Live Voting Roster (Secret — only voted status shown) */}
      <footer className="glass rounded-2xl px-4 py-3.5">
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          {alivePlayers.map((p) => (
            <div key={p.id} className="flex flex-col items-center gap-1" title={`${p.name}${p.hasVoted ? ' — A voté' : ' — En réflexion'}`}>
              <div className="relative">
                <PlayerAvatar
                  name={p.name}
                  colorIndex={p.colorIndex}
                  size="xs"
                  ring={p.hasVoted ? 'voted' : 'none'}
                />
                {p.hasVoted && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white text-zinc-950 shadow"
                  >
                    <Lock className="h-2 w-2" />
                  </motion.span>
                )}
              </div>
              <span className="max-w-[56px] truncate text-[10px] text-zinc-400">
                {p.name}
              </span>
            </div>
          ))}
          {eliminatedPlayers.length > 0 && (
            <div className="ml-2 border-l border-white/10 pl-3 text-[10px] uppercase tracking-[0.18em] text-zinc-600">
              {eliminatedPlayers.length} éliminé{eliminatedPlayers.length > 1 ? 's' : ''}
            </div>
          )}
        </div>
      </footer>
    </main>
  );
}
