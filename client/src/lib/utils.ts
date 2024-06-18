export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase();
}

const AVATAR_TONES = [
  'from-rose-500/30 to-red-900/40 text-rose-200 border-rose-500/30',
  'from-blue-500/30 to-indigo-900/40 text-blue-200 border-blue-500/30',
  'from-zinc-400/25 to-zinc-800/60 text-zinc-200 border-zinc-500/30',
  'from-sky-500/30 to-blue-950/40 text-sky-200 border-sky-500/30',
  'from-red-500/30 to-orange-950/40 text-red-200 border-red-500/30',
  'from-violet-500/25 to-zinc-900/50 text-violet-200 border-violet-500/30',
  'from-cyan-500/25 to-slate-900/50 text-cyan-200 border-cyan-500/30',
  'from-amber-500/20 to-zinc-900/50 text-amber-200 border-amber-500/30',
];

export function getAvatarTone(colorIndex: number): string {
  return AVATAR_TONES[Math.abs(colorIndex) % AVATAR_TONES.length];
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
}

export function buildInviteUrl(code: string): string {
  if (typeof window === 'undefined') return code;
  const url = new URL(window.location.href);
  url.search = `?code=${encodeURIComponent(code)}`;
  return url.toString();
}

export function formatEndReason(reason: string | null): { title: string; subtitle: string } {
  switch (reason) {
    case 'LAST_SURVIVOR':
      return {
        title: 'DERNIER SURVIVANT',
        subtitle: "Un seul joueur a survécu à l'expérience psychologique.",
      };
    case 'EXTINCTION':
      return {
        title: 'EXTINCTION TOTALE',
        subtitle: "Personne n'a survécu aux conséquences collectives.",
      };
    case 'MAX_ROUNDS':
      return {
        title: 'PROTOCOLE TERMINÉ',
        subtitle: 'Toutes les manches prévues ont été jouées.',
      };
    case 'HOST_ENDED':
      return {
        title: 'PARTIE CLÔTURÉE',
        subtitle: "L'hôte a mis fin à l'expérience.",
      };
    default:
      return {
        title: 'FIN DE PARTIE',
        subtitle: "Bilan complet de l'expérience RED OR BLUE.",
      };
  }
}
