import { BookOpen, LogOut, Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import { cn } from '../lib/utils';

interface HeaderProps {
  roomCode?: string | null;
  connected: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onOpenRules: () => void;
  onLeave?: () => void;
  showBrand?: boolean;
}

export function Header({
  roomCode,
  connected,
  muted,
  onToggleMute,
  onOpenRules,
  onLeave,
  showBrand = true,
}: HeaderProps) {
  return (
    <header className="relative z-30 flex w-full items-center justify-between px-4 py-4 sm:px-8 sm:py-5">
      {/* Left: Brand mark */}
      <div className="flex items-center gap-3">
        {showBrand ? (
          <div className="flex items-center gap-2.5 select-none">
            <div className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-zinc-950/90 shadow-inner">
              <div className="h-full w-1/2 bg-crimson" />
              <div className="h-full w-1/2 bg-electric" />
            </div>
            <span className="font-display text-sm font-bold tracking-[0.18em] text-zinc-100">
              <span className="text-crimson">RED</span>
              <span className="mx-1.5 text-zinc-500">OR</span>
              <span className="text-electric">BLUE</span>
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-zinc-500">
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                connected ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-amber-400 animate-pulse'
              )}
            />
            <span className="hidden sm:inline">{connected ? 'Temps réel actif' : 'Reconnexion...'}</span>
          </div>
        )}

        {roomCode && (
          <div className="hidden sm:flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 backdrop-blur-md">
            <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">SALLE</span>
            <span className="font-mono text-xs font-bold tracking-[0.2em] text-zinc-100">
              {roomCode}
            </span>
          </div>
        )}
      </div>

      {/* Right: HUD Actions */}
      <div className="flex items-center gap-2">
        {!connected && (
          <div className="flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300">
            <WifiOff className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Hors ligne</span>
          </div>
        )}
        {connected && showBrand && (
          <div className="hidden md:flex items-center gap-1.5 rounded-full border border-white/5 bg-white/[0.02] px-2.5 py-1 text-[11px] text-zinc-500">
            <Wifi className="h-3 w-3 text-emerald-400/80" />
            <span>Connecté</span>
          </div>
        )}

        <button
          type="button"
          onClick={onOpenRules}
          aria-label="Règles du jeu"
          className="flex h-9 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 text-xs font-medium text-zinc-300 backdrop-blur-md transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Règles</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Activer le son' : 'Couper le son'}
          className={cn(
            'flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition',
            muted
              ? 'border-white/10 bg-white/[0.02] text-zinc-500 hover:border-white/20 hover:text-zinc-200'
              : 'border-white/15 bg-white/[0.05] text-zinc-200 hover:border-white/25 hover:bg-white/[0.1]'
          )}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>

        {onLeave && (
          <button
            type="button"
            onClick={onLeave}
            aria-label="Quitter la salle"
            className="flex h-9 items-center gap-1.5 rounded-full border border-red-500/20 bg-red-500/[0.06] px-3 text-xs font-medium text-red-300 backdrop-blur-md transition hover:border-red-500/40 hover:bg-red-500/15 hover:text-red-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Quitter</span>
          </button>
        )}
      </div>
    </header>
  );
}
