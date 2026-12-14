import { Injectable, effect, inject, signal } from '@angular/core';
import { SkinService } from './skin.service';

const MUSIC_URL =
  'https://cdn.pixabay.com/download/audio/2026/09/03/audio_6409440535.mp3?filename=velariomusic-lofi-calm-596422.mp3';
const MUTE_KEY = 'unsi-bg-music-muted';
const BEAT = 0.2;

const PITCH: Record<string, number> = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440,
  C5: 523.25
};

/** Public-domain chorus of Jingle Bells (Pierpont, 1857). */
const JINGLE: [string, number][] = [
  ['E4', 2], ['E4', 2], ['E4', 4],
  ['E4', 2], ['E4', 2], ['E4', 4],
  ['E4', 2], ['G4', 2], ['C4', 3], ['D4', 1], ['E4', 8],
  ['F4', 2], ['F4', 2], ['F4', 3], ['F4', 1],
  ['F4', 2], ['E4', 2], ['E4', 2], ['E4', 2],
  ['E4', 2], ['D4', 2], ['D4', 2], ['E4', 2], ['D4', 4], ['G4', 4],
  ['E4', 2], ['E4', 2], ['E4', 4],
  ['E4', 2], ['E4', 2], ['E4', 4],
  ['E4', 2], ['G4', 2], ['C4', 3], ['D4', 1], ['E4', 8],
  ['F4', 2], ['F4', 2], ['F4', 3], ['F4', 1],
  ['F4', 2], ['E4', 2], ['E4', 2], ['E4', 2],
  ['G4', 2], ['G4', 2], ['F4', 2], ['D4', 2], ['C4', 8]
];

@Injectable({ providedIn: 'root' })
export class BackgroundMusicService {
  private skin = inject(SkinService);
  private audio: HTMLAudioElement | null = null;
  private gestureBound = false;
  private storefrontActive = true;
  private jingleOn = false;
  private audioCtx: AudioContext | null = null;
  private jingleGain: GainNode | null = null;
  private jingleTimer = 0;
  private jingleIndex = 0;
  private jingleTime = 0;

  readonly playing = signal(false);
  readonly muted = signal(false);
  readonly blocked = signal(false);

  constructor() {
    effect(() => {
      this.skin.skin();
      this.sync();
    });
  }

  init(): void {
    if (typeof window === 'undefined' || this.audio) return;

    const audio = new Audio(MUSIC_URL);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.28;
    audio.crossOrigin = 'anonymous';

    const mutedPref = localStorage.getItem(MUTE_KEY) === '1';
    audio.muted = mutedPref;
    this.muted.set(mutedPref);
    this.audio = audio;

    audio.addEventListener('play', () => {
      if (!this.jingleOn) this.playing.set(true);
    });
    audio.addEventListener('pause', () => {
      if (!this.jingleOn) this.playing.set(false);
    });

    this.sync();
  }

  setStorefrontActive(active: boolean): void {
    this.storefrontActive = active;
    this.sync();
  }

  toggleMute(): void {
    if (!this.audio) this.init();
    const next = !(this.audio?.muted ?? this.muted());
    if (this.audio) this.audio.muted = next;
    this.muted.set(next);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(MUTE_KEY, next ? '1' : '0');
    }
    this.sync(true);
  }

  private wantsJingle(): boolean {
    return this.storefrontActive && !this.muted() && this.skin.skin() === 'christmas';
  }

  private sync(fromGesture = false): void {
    if (typeof window === 'undefined') return;
    if (this.wantsJingle()) {
      this.audio?.pause();
      this.startJingle(fromGesture);
      return;
    }
    this.stopJingle();
    if (!this.storefrontActive || this.muted()) {
      this.audio?.pause();
      return;
    }
    this.tryPlay(fromGesture);
  }

  private tryPlay(fromGesture = false): void {
    if (!this.audio || !this.storefrontActive || this.audio.muted || this.jingleOn) return;

    const result = this.audio.play();
    if (result && typeof result.then === 'function') {
      result
        .then(() => {
          this.blocked.set(false);
          this.unbindGesture();
        })
        .catch(() => {
          this.blocked.set(true);
          if (!fromGesture) this.bindGesture();
        });
    }
  }

  private startJingle(fromGesture = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const resume = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
    resume
      .then(() => {
        if (!this.wantsJingle() || !this.jingleGain) return;
        this.jingleGain.gain.cancelScheduledValues(ctx.currentTime);
        this.jingleGain.gain.setValueAtTime(0.12, ctx.currentTime);
        if (!this.jingleOn) {
          this.jingleOn = true;
          this.jingleIndex = 0;
          this.jingleTime = ctx.currentTime + 0.05;
          this.scheduleJingle();
          this.jingleTimer = window.setInterval(() => this.scheduleJingle(), 250);
        }
        this.playing.set(true);
        this.blocked.set(false);
        this.unbindGesture();
      })
      .catch(() => {
        this.blocked.set(true);
        if (!fromGesture) this.bindGesture();
      });
  }

  private stopJingle(): void {
    if (this.jingleTimer) {
      clearInterval(this.jingleTimer);
      this.jingleTimer = 0;
    }
    this.jingleOn = false;
    if (this.jingleGain && this.audioCtx) {
      const now = this.audioCtx.currentTime;
      this.jingleGain.gain.cancelScheduledValues(now);
      this.jingleGain.gain.setValueAtTime(0.0001, now);
    }
    if (!this.audio || this.audio.paused) this.playing.set(false);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const Ctx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.audioCtx = new Ctx();
      this.jingleGain = this.audioCtx.createGain();
      this.jingleGain.gain.value = 0.12;
      this.jingleGain.connect(this.audioCtx.destination);
    }
    return this.audioCtx;
  }

  private scheduleJingle(): void {
    const ctx = this.audioCtx;
    const master = this.jingleGain;
    if (!ctx || !master || !this.jingleOn) return;
    const horizon = ctx.currentTime + 1.2;
    while (this.jingleTime < horizon) {
      const [note, beats] = JINGLE[this.jingleIndex];
      const duration = beats * BEAT;
      const freq = PITCH[note];
      if (freq) this.bell(ctx, master, this.jingleTime, freq, Math.min(duration * 0.92, 0.7));
      this.jingleTime += duration;
      this.jingleIndex = (this.jingleIndex + 1) % JINGLE.length;
      if (this.jingleIndex === 0) this.jingleTime += BEAT * 4;
    }
  }

  private bell(ctx: AudioContext, master: GainNode, time: number, freq: number, duration: number): void {
    const tone = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const overtoneGain = ctx.createGain();
    tone.type = 'sine';
    overtone.type = 'triangle';
    tone.frequency.setValueAtTime(freq, time);
    overtone.frequency.setValueAtTime(freq * 2.01, time);
    overtoneGain.gain.value = 0.22;
    tone.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(master);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.9, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    tone.start(time);
    overtone.start(time);
    tone.stop(time + duration + 0.02);
    overtone.stop(time + duration + 0.02);
  }

  private bindGesture(): void {
    if (this.gestureBound || typeof window === 'undefined') return;
    this.gestureBound = true;
    window.addEventListener('pointerdown', this.onFirstGesture, { once: true, capture: true });
    window.addEventListener('keydown', this.onFirstGesture, { once: true, capture: true });
  }

  private unbindGesture(): void {
    if (!this.gestureBound || typeof window === 'undefined') return;
    window.removeEventListener('pointerdown', this.onFirstGesture, true);
    window.removeEventListener('keydown', this.onFirstGesture, true);
    this.gestureBound = false;
  }

  private onFirstGesture = (): void => {
    this.gestureBound = false;
    this.sync(true);
  };
}
