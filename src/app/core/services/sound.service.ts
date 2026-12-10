import { isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';

const STORAGE_KEY = 'pg-sound';

interface AudioGraph {
  ctx: AudioContext;
  noise: AudioBuffer;
  out: GainNode;
}

/**
 * Small synthesised sound kit (Web Audio, no files): key, clack, pop, rustle, bump, thunk.
 *
 * - On by default with a mouse; off by default on touch devices, where page audio can
 *   pause the reader's music. The reader's choice is remembered.
 * - Browsers only allow audio after a click or key press, so the context is created on
 *   the first one anywhere in the app. Until then every sound is a silent no-op.
 */
@Injectable({ providedIn: 'root' })
export class SoundService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly enabledSignal = signal(this.initialEnabled());
  readonly enabled = this.enabledSignal.asReadonly();

  private graphRef: AudioGraph | null = null;
  private lastKey = 0;
  private lastClack = 0;
  private lastRustle = 0;

  constructor() {
    if (!this.isBrowser) return;
    const unlock = () => this.ensure();
    window.addEventListener('pointerdown', unlock, { capture: true });
    window.addEventListener('keydown', unlock, { capture: true });
    // Mobile browsers suspend audio after calls or app switches; pick it back up on return.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.enabled()) this.ensure();
    });
  }

  toggle(): void {
    this.setEnabled(!this.enabled());
  }

  setEnabled(on: boolean): void {
    this.enabledSignal.set(on);
    try {
      localStorage.setItem(STORAGE_KEY, on ? '1' : '0');
    } catch {
      // Storage blocked: the choice lasts for this visit only.
    }
    if (on) {
      this.ensure();
      this.pop();
    }
  }

  /** Typing: one soft key press. */
  key(): void {
    const now = performance.now();
    if (now - this.lastKey < 28) return;
    this.lastKey = now;
    const f = 2300 + Math.random() * 1400;
    this.burst(f, 1.6, 0.34, 0.028);
    this.tone(170 + Math.random() * 60, 0.06, 0.045, 'triangle');
    setTimeout(() => this.burst(f * 1.5, 2.4, 0.13, 0.018), 38 + Math.random() * 30);
  }

  /** Counters: a mechanical tick each time the number changes. */
  clack(): void {
    const now = performance.now();
    if (now - this.lastClack < 46) return;
    this.lastClack = now;
    this.burst(3000 + Math.random() * 900, 7, 0.22, 0.022);
    this.tone(820 + Math.random() * 260, 0.02, 0.018, 'square');
  }

  /** Something appears or succeeds. */
  pop(): void {
    this.tone(600, 0.06, 0.09, 'triangle');
    this.burst(2400, 2, 0.12, 0.03);
  }

  /** Paper: hovering a cut-out, switching a tab. */
  rustle(): void {
    const now = performance.now();
    if (now - this.lastRustle < 120) return;
    this.lastRustle = now;
    this.burst(1800 + Math.random() * 1600, 0.7, 0.09, 0.09);
    setTimeout(() => this.burst(3200 + Math.random() * 1200, 0.9, 0.05, 0.06), 45);
  }

  /** A collision; v is 0–1 strength. */
  bump(v: number): void {
    this.burst(420 + v * 600, 1.4, 0.12 + 0.3 * v, 0.07);
    this.tone(120 + v * 60, 0.05 + 0.06 * v, 0.09, 'sine');
  }

  /** A heavy landing, or an error. */
  thunk(): void {
    this.tone(95, 0.12, 0.2, 'sine');
    this.burst(700, 1, 0.18, 0.08);
  }

  private initialEnabled(): boolean {
    if (!this.isBrowser) return false;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) return saved === '1';
    } catch {
      // Fall through to the device default.
    }
    return !window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  }

  private ensure(): void {
    if (!this.isBrowser || !this.enabled()) return;
    try {
      if (!this.graphRef) {
        const ctx = new AudioContext();
        const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.06), ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3);
        const out = ctx.createGain();
        out.gain.value = 0.5;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        out.connect(comp).connect(ctx.destination);
        this.graphRef = { ctx, noise, out };
      }
      if (this.graphRef.ctx.state !== 'running') void this.graphRef.ctx.resume().catch(() => undefined);
    } catch {
      // Web Audio unavailable: stay silent.
    }
  }

  private graph(): AudioGraph | null {
    const g = this.graphRef;
    return this.enabled() && g && g.ctx.state === 'running' ? g : null;
  }

  private burst(freq: number, q: number, vol: number, dur: number): void {
    const g = this.graph();
    if (!g) return;
    const t = g.ctx.currentTime;
    const src = g.ctx.createBufferSource();
    const band = g.ctx.createBiquadFilter();
    const gain = g.ctx.createGain();
    src.buffer = g.noise;
    band.type = 'bandpass';
    band.frequency.value = freq;
    band.Q.value = q;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(band).connect(gain).connect(g.out);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  private tone(freq: number, vol: number, dur: number, type: OscillatorType): void {
    const g = this.graph();
    if (!g) return;
    const t = g.ctx.currentTime;
    const osc = g.ctx.createOscillator();
    const gain = g.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.6, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(g.out);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
}
