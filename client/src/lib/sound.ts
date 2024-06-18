/**
 * Procedural Web Audio API sound engine for RED OR BLUE.
 * Zero external audio assets required; gracefully handles autoplay policies.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    try {
      this.muted = localStorage.getItem('redorblue_muted') === '1';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem('redorblue_muted', muted ? '1' : '0');
    } catch {
      // ignore
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.playClick();
    }
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public unlock(): void {
    this.getContext();
  }

  public playClick(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.055);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playJoin(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [440, 659.25];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.07);
      gain.gain.setValueAtTime(0.0001, now + i * 0.07);
      gain.gain.linearRampToValueAtTime(0.06, now + i * 0.07 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.27);
    });
  }

  public playVoteLock(choice: 'RED' | 'BLUE'): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep cinematic thud
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(choice === 'RED' ? 130 : 165, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.35);
    subGain.gain.setValueAtTime(0.22, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.4);

    // Character harmonic
    const tone = ctx.createOscillator();
    const toneGain = ctx.createGain();
    tone.type = choice === 'RED' ? 'sawtooth' : 'sine';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(choice === 'RED' ? 520 : 1400, now);
    tone.frequency.setValueAtTime(choice === 'RED' ? 196 : 523.25, now);
    tone.frequency.exponentialRampToValueAtTime(choice === 'RED' ? 146.83 : 659.25, now + 0.28);
    toneGain.gain.setValueAtTime(0.07, now);
    toneGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    tone.connect(filter);
    filter.connect(toneGain);
    toneGain.connect(ctx.destination);
    tone.start(now);
    tone.stop(now + 0.34);
  }

  public playTick(urgent = false): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = urgent ? 'square' : 'sine';
    osc.frequency.setValueAtTime(urgent ? 980 : 640, now);
    osc.frequency.exponentialRampToValueAtTime(urgent ? 520 : 420, now + 0.045);
    gain.gain.setValueAtTime(urgent ? 0.065 : 0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playCountdownPulse(finalGo = false): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = finalGo ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(finalGo ? 523.25 : 220, now);
    osc.frequency.exponentialRampToValueAtTime(finalGo ? 783.99 : 110, now + (finalGo ? 0.35 : 0.2));
    gain.gain.setValueAtTime(finalGo ? 0.14 : 0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (finalGo ? 0.42 : 0.25));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public playReveal(scenario: 'COLLECTIVE_VICTORY' | 'RED_MAJORITY_KILL' | 'UNANIMOUS_RED' | 'ALL_TIMEOUT'): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (scenario === 'COLLECTIVE_VICTORY') {
      // Luminous uplifting chord swell (C major 9)
      const notes = [261.63, 329.63, 392.0, 493.88, 587.33];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.05);
        gain.gain.setValueAtTime(0.0001, now + i * 0.05);
        gain.gain.linearRampToValueAtTime(0.065, now + i * 0.05 + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.05);
        osc.stop(now + 1.65);
      });
    } else if (scenario === 'RED_MAJORITY_KILL' || scenario === 'ALL_TIMEOUT') {
      // Ominous bass drop + tense dissonant fifth
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(480, now);
      filter.frequency.exponentialRampToValueAtTime(90, now + 1.1);
      sub.frequency.setValueAtTime(98, now);
      sub.frequency.exponentialRampToValueAtTime(36.7, now + 1.15);
      subGain.gain.setValueAtTime(0.18, now);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
      sub.connect(filter);
      filter.connect(subGain);
      subGain.connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 1.3);

      const stab = ctx.createOscillator();
      const stabGain = ctx.createGain();
      stab.type = 'triangle';
      stab.frequency.setValueAtTime(146.83, now + 0.04); // D3
      stabGain.gain.setValueAtTime(0.09, now + 0.04);
      stabGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      stab.connect(stabGain);
      stabGain.connect(ctx.destination);
      stab.start(now + 0.04);
      stab.stop(now + 0.95);
    } else {
      // Unanimous RED: tense resonant metallic pulse
      const notes = [196, 293.66, 207.65];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.04);
        gain.gain.setValueAtTime(0.06, now + idx * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.04);
        osc.stop(now + 1.15);
      });
    }
  }

  public playVictory(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const melody = [392.0, 493.88, 587.33, 783.99];
    melody.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.11);
      gain.gain.setValueAtTime(0.0001, now + i * 0.11);
      gain.gain.linearRampToValueAtTime(0.09, now + i * 0.11 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.7);
    });
  }
}

export const sound = new SoundEngine();
