import { bus } from '@/core/EventBus';

const MUTE_KEY = 'decodify.audio.muted';

type Wave = OscillatorType;

/**
 * Lightweight Web Audio synthesizer + event-driven SFX/music manager (H4).
 *
 * Zero external audio downloads required, works offline, and respects browser
 * autoplay policies by resuming the AudioContext on first user interaction.
 */
class AudioManager {
  private ctx: AudioContext | null = null;
  private muted = false;
  private initialized = false;
  private musicTimer: number | null = null;
  private musicStep = 0;

  init(): void {
    if (this.initialized) return;
    this.initialized = true;

    try {
      this.muted = typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }

    if (typeof window !== 'undefined') {
      const unlock = () => this.ensureContext();
      window.addEventListener('pointerdown', unlock, { once: true });
      window.addEventListener('keydown', unlock, { once: true });
      window.addEventListener('keydown', (e) => {
        if (e.code === 'KeyM' && !e.repeat) {
          this.toggleMute();
        }
      });
    }

    bus.on('player:jumped', () => this.tone(320, 560, 0.1, 'triangle', 0.12));
    bus.on('coins:changed', () => this.tone(740, 1120, 0.09, 'sine', 0.11));
    bus.on('rescue:completed', () => this.arpeggio([523, 659, 784, 1046], 0.08, 'triangle', 0.14));
    bus.on('player:damaged', () => this.tone(220, 90, 0.22, 'sawtooth', 0.16));
    bus.on('weapon:attack', ({ weaponId }) => {
      if (weaponId === 'guardian-blade') {
        this.tone(480, 180, 0.1, 'sawtooth', 0.12);
      } else {
        this.tone(880, 260, 0.12, 'square', 0.1);
      }
    });
    bus.on('weapon:collected', () => this.arpeggio([440, 554, 659], 0.09, 'sine', 0.14));
    bus.on('fragment:collected', () => this.arpeggio([587, 740, 880], 0.08, 'sine', 0.13));
    bus.on('crystal:collected', () => this.arpeggio([523, 659, 784, 988], 0.09, 'sine', 0.14));
    bus.on('gravity:unlocked', () => this.arpeggio([392, 523, 659, 784], 0.1, 'triangle', 0.15));
    bus.on('gravity:switched', ({ direction }) => {
      if (direction < 0) this.tone(280, 680, 0.18, 'sine', 0.14);
      else this.tone(680, 280, 0.18, 'sine', 0.14);
    });
    bus.on('switch:activated', () => this.tone(420, 640, 0.12, 'square', 0.1));
    bus.on('gate:opened', () => this.arpeggio([330, 440, 660], 0.1, 'triangle', 0.14));
    bus.on('enemy:defeated', () => this.tone(260, 120, 0.12, 'square', 0.1));
    bus.on('boss:started', () => this.arpeggio([146, 138, 130, 110], 0.14, 'sawtooth', 0.16));
    bus.on('boss:attack', () => this.tone(180, 95, 0.2, 'sawtooth', 0.14));
    bus.on('boss:defeated', () => this.arpeggio([523, 659, 784, 1046, 1318], 0.11, 'triangle', 0.16));
    bus.on('level:complete', () => this.arpeggio([523, 659, 784, 1046], 0.1, 'triangle', 0.14));

    this.startAmbientLoop();
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setMuted(value: boolean): void {
    this.muted = value;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(MUTE_KEY, value ? '1' : '0');
      }
    } catch {
      // ignore storage errors
    }
    bus.emit('audio:mute-changed', { muted: value });
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(freqStart: number, freqEnd: number, duration: number, type: Wave, volume: number): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  private arpeggio(freqs: number[], stepSec: number, type: Wave, volume: number): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    freqs.forEach((f, idx) => {
      const start = ctx.currentTime + idx * stepSec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + stepSec * 1.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + stepSec * 1.5);
    });
  }

  private startAmbientLoop(): void {
    if (typeof window === 'undefined' || this.musicTimer !== null) return;
    const notes = [220, 261.63, 329.63, 293.66, 220, 246.94, 329.63, 392];
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const freq = notes[this.musicStep % notes.length];
      this.musicStep += 1;
      this.tone(freq, freq, 0.35, 'sine', 0.025);
    }, 480);
  }
}

export const audio = new AudioManager();
