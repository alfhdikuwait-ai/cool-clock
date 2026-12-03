import { SoundId } from '../types/clock';

export interface SoundOption {
  id: SoundId;
  name: string;
  description: string;
}

export const SOUND_OPTIONS: SoundOption[] = [
  { id: 'chime', name: 'Morning Chime', description: 'Warm ascending triad bells' },
  { id: 'digital', name: 'Classic Digital', description: 'Crisp double-pulse alarm beep' },
  { id: 'bell', name: 'Brass Bell', description: 'Resonant metallic chime strike' },
  { id: 'pulse', name: 'Soft Pulse', description: 'Gentle rhythmic sine tone' },
  { id: 'radar', name: 'Radar Ping', description: 'High-clarity dual-frequency sweep' },
  { id: 'zen', name: 'Zen Singing Bowl', description: 'Deep harmonic calm resonance' },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private loopTimer: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public playOnce(sound: SoundId): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    switch (sound) {
      case 'chime': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.14);
          gain.gain.setValueAtTime(0.0001, now + i * 0.14);
          gain.gain.exponentialRampToValueAtTime(0.22, now + i * 0.14 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.55);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.14);
          osc.stop(now + i * 0.14 + 0.58);
        });
        break;
      }

      case 'digital': {
        [0, 0.14, 0.36, 0.5].forEach((offset) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(1760, now + offset);
          gain.gain.setValueAtTime(0.0001, now + offset);
          gain.gain.linearRampToValueAtTime(0.09, now + offset + 0.01);
          gain.gain.linearRampToValueAtTime(0.0001, now + offset + 0.09);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + 0.1);
        });
        break;
      }

      case 'bell': {
        const partials = [
          { freq: 587.33, amp: 0.24, dur: 1.1 },
          { freq: 1174.66, amp: 0.12, dur: 0.85 },
          { freq: 1762.0, amp: 0.06, dur: 0.55 },
        ];
        partials.forEach(({ freq, amp, dur }) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(amp, now + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + dur + 0.05);
        });
        break;
      }

      case 'pulse': {
        [0, 0.32].forEach((offset) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(440, now + offset);
          osc.frequency.exponentialRampToValueAtTime(554.37, now + offset + 0.22);
          gain.gain.setValueAtTime(0.0001, now + offset);
          gain.gain.exponentialRampToValueAtTime(0.2, now + offset + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.28);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + 0.3);
        });
        break;
      }

      case 'radar': {
        [0, 0.22, 0.44].forEach((offset) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(880, now + offset);
          osc.frequency.exponentialRampToValueAtTime(1320, now + offset + 0.12);
          gain.gain.setValueAtTime(0.0001, now + offset);
          gain.gain.linearRampToValueAtTime(0.09, now + offset + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.16);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + 0.18);
        });
        break;
      }

      case 'zen': {
        const freqs = [293.66, 440, 587.33];
        freqs.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(0.18 / (idx + 1), now + 0.08);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 1.5);
        });
        break;
      }
    }
  }

  public startLoop(sound: SoundId): void {
    this.stopLoop();
    this.playOnce(sound);
    const intervalMs = sound === 'zen' || sound === 'bell' ? 2100 : 1400;
    this.loopTimer = window.setInterval(() => {
      this.playOnce(sound);
    }, intervalMs);
  }

  public stopLoop(): void {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  public playHourlyChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [659.25, 523.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.25);
      gain.gain.setValueAtTime(0.0001, now + i * 0.25);
      gain.gain.exponentialRampToValueAtTime(0.15, now + i * 0.25 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.25 + 0.75);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.25);
      osc.stop(now + i * 0.25 + 0.8);
    });
  }
}

export const soundEngine = new SoundEngine();
