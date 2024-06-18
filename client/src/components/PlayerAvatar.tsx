import { cn, getAvatarTone, getInitials } from '../lib/utils';

interface PlayerAvatarProps {
  name: string;
  colorIndex: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  ring?: 'none' | 'ready' | 'voted' | 'alive' | 'dead' | 'red' | 'blue' | 'host';
  className?: string;
}

export function PlayerAvatar({
  name,
  colorIndex,
  size = 'md',
  ring = 'none',
  className,
}: PlayerAvatarProps) {
  const sizeClass = {
    xs: 'h-7 w-7 text-[10px]',
    sm: 'h-9 w-9 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-14 w-14 text-base',
  }[size];

  const ringClass = {
    none: '',
    ready: 'ring-2 ring-emerald-400/70 ring-offset-2 ring-offset-[#09090B]',
    voted: 'ring-2 ring-white/85 ring-offset-2 ring-offset-[#09090B] shadow-[0_0_16px_rgba(255,255,255,0.4)]',
    alive: 'ring-1 ring-emerald-400/40',
    dead: 'grayscale opacity-45 ring-1 ring-red-500/30',
    red: 'ring-2 ring-crimson ring-offset-2 ring-offset-[#09090B]',
    blue: 'ring-2 ring-electric ring-offset-2 ring-offset-[#09090B]',
    host: 'ring-2 ring-amber-400/70 ring-offset-2 ring-offset-[#09090B]',
  }[ring];

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full border bg-gradient-to-br font-display font-bold tracking-wide select-none transition-all duration-300',
        sizeClass,
        getAvatarTone(colorIndex),
        ringClass,
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}
