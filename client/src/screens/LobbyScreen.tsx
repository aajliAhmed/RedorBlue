import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  Copy,
  Crown,
  Link2,
  Play,
  SlidersHorizontal,
  Timer,
  Layers,
  UserX,
  Users,
} from 'lucide-react';
import { GAME_CONSTANTS, type GameSettings, type GameStateSnapshot } from '../types';
import { buildInviteUrl, cn, copyToClipboard } from '../lib/utils';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { sound } from '../lib/sound';

interface LobbyScreenProps {
  state: GameStateSnapshot;
  myPlayerId: string;
  onToggleReady: () => void;
  onStartGame: () => void;
  onUpdateSettings: (settings: Partial<GameSettings>) => void;
  onKickPlayer: (targetPlayerId: string) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export function LobbyScreen({
  state,
  myPlayerId,
  onToggleReady,
  onStartGame,
  onUpdateSettings,
  onKickPlayer,
  onNotify,
}: LobbyScreenProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const me = state.players.find((p) => p.id === myPlayerId);
  const isHost = Boolean(me?.isHost);
  const readyCount = state.players.filter((p) => p.isReady).length;
  const fillPercent = Math.min(100, (state.connectedCount / GAME_CONSTANTS.MAX_PLAYERS) * 100);
  const minMarkerPercent = (GAME_CONSTANTS.MIN_PLAYERS / GAME_CONSTANTS.MAX_PLAYERS) * 100;

  const handleCopyCode = async () => {
    const ok = await copyToClipboard(state.code);
    if (ok) {
      sound.playClick();
      setCopiedCode(true);
      onNotify(`Code ${state.code} copié.`, 'success');
      setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(buildInviteUrl(state.code));
    if (ok) {
      sound.playClick();
      setCopiedLink(true);
      onNotify("Lien d'invitation copié.", 'success');
      setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  return (
    <main className="relative z-10 mx-auto flex min-h-[calc(100vh-80px)] w-full max-w-6xl flex-col px-4 pb-32 pt-2 sm:px-6 lg:px-8">
      {/* Room Hero Card */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass relative overflow-hidden rounded-3xl p-5 sm:p-6"
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-crimson/70 via-white/20 to-electric/70" />

        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Room code block */}
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.3em] text-zinc-500">
              Salle d&apos;attente · Code privé
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="font-mono text-4xl font-bold tracking-[0.26em] text-white sm:text-5xl">
                {state.code}
              </h1>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="flex h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:bg-white/10"
                >
                  {copiedCode ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedCode ? 'Copié' : 'Code'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex h-10 items-center gap-1.5 rounded-xl border border-blue-500/25 bg-blue-500/[0.08] px-3.5 text-xs font-medium text-blue-200 transition hover:border-blue-500/45 hover:bg-blue-500/15"
                >
                  {copiedLink ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Link2 className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedLink ? 'Lien copié' : 'Inviter'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Capacity & Quick Info */}
          <div className="flex flex-col gap-3 sm:min-w-[290px]">
            <div className="flex items-end justify-between">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Users className="h-4 w-4 text-zinc-300" />
                <span>Joueurs connectés</span>
              </div>
              <div className="font-mono text-2xl font-bold tabular-nums text-white">
                {state.connectedCount}
                <span className="text-base font-normal text-zinc-500">
                  {' '}
                  / {GAME_CONSTANTS.MAX_PLAYERS}
                </span>
              </div>
            </div>

            {/* Segmented fill bar with MIN 5 threshold */}
            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <motion.div
                initial={false}
                animate={{ width: `${fillPercent}%` }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  'h-full rounded-full transition-colors',
                  state.connectedCount >= GAME_CONSTANTS.MIN_PLAYERS
                    ? 'bg-gradient-to-r from-electric to-emerald-400'
                    : 'bg-gradient-to-r from-crimson to-amber-500'
                )}
              />
              <div
                style={{ left: `${minMarkerPercent}%` }}
                className="absolute top-0 bottom-0 w-[2px] bg-white/60"
                title="Minimum 5 joueurs"
              />
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <span
                className={cn(
                  state.connectedCount >= GAME_CONSTANTS.MIN_PLAYERS
                    ? 'text-emerald-400'
                    : 'text-amber-300'
                )}
              >
                {state.connectedCount >= GAME_CONSTANTS.MIN_PLAYERS
                  ? 'Minimum atteint — prêt à lancer'
                  : `Minimum ${GAME_CONSTANTS.MIN_PLAYERS} joueurs requis`}
              </span>
              <span className="font-mono text-zinc-500">
                {readyCount}/{state.players.length} prêts
              </span>
            </div>
          </div>
        </div>

        {/* Settings Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3.5">
          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.02] px-3 py-1 font-mono">
              <Timer className="h-3.5 w-3.5 text-crimson" />
              {state.settings.roundDurationSec}s / manche
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.02] px-3 py-1 font-mono">
              <Layers className="h-3.5 w-3.5 text-electric-soft" />
              {state.settings.maxRounds === 0 ? 'Manches illimitées' : `${state.settings.maxRounds} manches max`}
            </span>
          </div>

          {isHost && (
            <button
              type="button"
              onClick={() => setShowSettings((v) => !v)}
              className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Paramètres</span>
            </button>
          )}
        </div>

        {/* Collapsible Host Settings */}
        <AnimatePresence>
          {isHost && showSettings && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-4 grid grid-cols-1 gap-4 rounded-2xl border border-white/[0.06] bg-zinc-950/50 p-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-500">
                    Durée du vote
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {GAME_CONSTANTS.ALLOWED_ROUND_DURATIONS.map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => onUpdateSettings({ roundDurationSec: sec })}
                        className={cn(
                          'rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold transition',
                          state.settings.roundDurationSec === sec
                            ? 'border-crimson/60 bg-crimson/20 text-white'
                            : 'border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/25'
                        )}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-zinc-500">
                    Limite de manches
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {GAME_CONSTANTS.ALLOWED_MAX_ROUNDS.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => onUpdateSettings({ maxRounds: r })}
                        className={cn(
                          'rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold transition',
                          state.settings.maxRounds === r
                            ? 'border-electric/60 bg-electric/20 text-white'
                            : 'border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/25'
                        )}
                      >
                        {r === 0 ? 'Illimité' : `${r}`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      {/* Player Roster Grid */}
      <section className="mt-5">
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.26em] text-zinc-500">
            Participants ({state.players.length})
          </h2>
          {!isHost && (
            <span className="text-xs text-zinc-500">
              En attente que l&apos;hôte lance la partie…
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {state.players.map((player) => {
              const isMe = player.id === myPlayerId;
              return (
                <motion.div
                  key={player.id}
                  layout
                  initial={{ opacity: 0, scale: 0.92, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.25 }}
                  className={cn(
                    'glass group relative flex items-center justify-between gap-3 rounded-2xl p-4 transition',
                    player.isReady && 'border-emerald-500/30 bg-emerald-500/[0.03]',
                    isMe && 'ring-1 ring-white/20',
                    !player.isConnected && 'opacity-50'
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <PlayerAvatar
                      name={player.name}
                      colorIndex={player.colorIndex}
                      size="md"
                      ring={player.isReady ? 'ready' : player.isHost ? 'host' : 'none'}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate font-display text-sm font-semibold text-white">
                          {player.name}
                        </p>
                        {isMe && (
                          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-zinc-300">
                            Moi
                          </span>
                        )}
                        {player.isHost && (
                          <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                        )}
                      </div>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium">
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            !player.isConnected
                              ? 'bg-zinc-600'
                              : player.isReady
                              ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                              : 'bg-zinc-500'
                          )}
                        />
                        <span
                          className={cn(
                            !player.isConnected
                              ? 'text-zinc-500'
                              : player.isReady
                              ? 'text-emerald-300'
                              : 'text-zinc-400'
                          )}
                        >
                          {!player.isConnected
                            ? 'Déconnecté'
                            : player.isReady
                            ? 'READY'
                            : 'NOT READY'}
                        </span>
                      </p>
                    </div>
                  </div>

                  {isHost && !isMe && (
                    <button
                      type="button"
                      onClick={() => onKickPlayer(player.id)}
                      title={`Exclure ${player.name}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-transparent text-zinc-600 opacity-60 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-300 group-hover:opacity-100"
                    >
                      <UserX className="h-4 w-4" />
                    </button>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>

          {/* Subtle empty slot placeholders when < 5 */}
          {Array.from({ length: Math.max(0, GAME_CONSTANTS.MIN_PLAYERS - state.players.length) }).map(
            (_, idx) => (
              <div
                key={`slot-${idx}`}
                className="flex items-center gap-3 rounded-2xl border border-dashed border-white/[0.08] bg-white/[0.01] p-4"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-dashed border-white/10 text-zinc-700">
                  <span className="font-mono text-xs">+</span>
                </div>
                <span className="text-xs text-zinc-600">Place en attente…</span>
              </div>
            )
          )}
        </div>
      </section>

      {/* Bottom Sticky Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[#09090B]/82 px-4 py-4 backdrop-blur-xl sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onToggleReady();
            }}
            className={cn(
              'flex items-center justify-center gap-2.5 rounded-2xl border px-6 py-3.5 font-display text-xs font-bold uppercase tracking-[0.2em] transition sm:w-auto',
              me?.isReady
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/20'
                : 'border-white/15 bg-white/[0.04] text-zinc-200 hover:border-white/30 hover:bg-white/[0.08]'
            )}
          >
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                me?.isReady ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]' : 'bg-zinc-500'
              )}
            />
            <span>{me?.isReady ? 'READY — ANNULER' : 'MARQUER READY'}</span>
          </button>

          {isHost ? (
            <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
              <button
                type="button"
                disabled={!state.canStart}
                onClick={() => {
                  sound.unlock();
                  sound.playClick();
                  onStartGame();
                }}
                className={cn(
                  'flex items-center justify-center gap-2.5 rounded-2xl px-8 py-3.5 font-display text-sm font-bold uppercase tracking-[0.2em] text-white transition',
                  state.canStart
                    ? 'bg-gradient-to-r from-crimson via-red-600 to-electric shadow-[0_12px_40px_-10px_rgba(239,68,68,0.55)] hover:brightness-110'
                    : 'cursor-not-allowed border border-white/10 bg-white/[0.04] text-zinc-500'
                )}
              >
                <Play className="h-4 w-4 fill-current" />
                <span>START GAME</span>
              </button>
              {state.startBlockReason && (
                <p className="text-center text-[11px] text-amber-300/90 sm:text-right">
                  {state.startBlockReason}
                </p>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-5 py-3.5 text-xs text-zinc-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-electric" />
              <span>En attente du lancement par l&apos;hôte</span>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
