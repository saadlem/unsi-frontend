import { Injectable, effect, inject, signal } from '@angular/core';
import { SkinService } from './skin.service';

const MUSIC_URL =
  'https://cdn.pixabay.com/download/audio/2026/09/03/audio_6409440535.mp3?filename=velariomusic-lofi-calm-596422.mp3';
/** SheetSound SS 101. Free for commercial site use, no credit required. */
const JINGLE_URL = 'assets/audio/jingle-bells.mp3';
/** Pixabay Content License, SunnyVibesAudio. Free for a commercial site, no credit required. */
const EID_ADHA_URL = 'assets/audio/eid-qurban.mp3';
const MUTE_KEY = 'unsi-bg-music-muted';

@Injectable({ providedIn: 'root' })
export class BackgroundMusicService {
  private skin = inject(SkinService);
  private calm: HTMLAudioElement | null = null;
  private jingle: HTMLAudioElement | null = null;
  private eidAdha: HTMLAudioElement | null = null;
  private gestureBound = false;
  private storefrontActive = true;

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
    if (typeof window === 'undefined' || this.calm) return;

    const mutedPref = localStorage.getItem(MUTE_KEY) === '1';
    this.muted.set(mutedPref);
    this.calm = this.createAudio(MUSIC_URL, mutedPref);
    this.jingle = this.createAudio(JINGLE_URL, mutedPref);
    this.eidAdha = this.createAudio(EID_ADHA_URL, mutedPref);
    this.sync();
  }

  setStorefrontActive(active: boolean): void {
    this.storefrontActive = active;
    this.sync();
  }

  toggleMute(): void {
    if (!this.calm) this.init();
    const next = !this.muted();
    this.muted.set(next);
    for (const audio of this.players()) audio.muted = next;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(MUTE_KEY, next ? '1' : '0');
    }
    this.sync(true);
  }

  private createAudio(url: string, muted: boolean): HTMLAudioElement {
    const audio = new Audio(url);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.28;
    audio.muted = muted;
    audio.addEventListener('play', () => {
      if (audio === this.activeAudio()) this.playing.set(true);
    });
    audio.addEventListener('pause', () => {
      if (audio === this.activeAudio()) this.playing.set(false);
    });
    return audio;
  }

  private players(): HTMLAudioElement[] {
    return [this.calm, this.jingle, this.eidAdha].filter((audio): audio is HTMLAudioElement => !!audio);
  }

  private activeAudio(): HTMLAudioElement | null {
    const skin = this.skin.skin();
    if (skin === 'christmas') return this.jingle;
    if (skin === 'eid_adha') return this.eidAdha;
    return this.calm;
  }

  private sync(fromGesture = false): void {
    if (!this.calm || !this.jingle || !this.eidAdha) return;
    const active = this.activeAudio();
    for (const audio of this.players()) {
      if (audio !== active) audio.pause();
    }

    if (!this.storefrontActive || this.muted() || !active) {
      active?.pause();
      this.playing.set(false);
      return;
    }
    this.tryPlay(active, fromGesture);
  }

  private tryPlay(audio: HTMLAudioElement, fromGesture = false): void {
    const result = audio.play();
    if (result && typeof result.then === 'function') {
      result
        .then(() => {
          this.blocked.set(false);
          this.playing.set(true);
          this.unbindGesture();
        })
        .catch(() => {
          this.playing.set(false);
          this.blocked.set(true);
          if (!fromGesture) this.bindGesture();
        });
    }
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
