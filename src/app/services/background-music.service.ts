import { Injectable, signal } from '@angular/core';

const MUSIC_URL =
  'https://cdn.pixabay.com/download/audio/2026/09/03/audio_6409440535.mp3?filename=velariomusic-lofi-calm-596422.mp3';
const MUTE_KEY = 'unsi-bg-music-muted';

@Injectable({ providedIn: 'root' })
export class BackgroundMusicService {
  private audio: HTMLAudioElement | null = null;
  private gestureBound = false;
  private storefrontActive = true;

  readonly playing = signal(false);
  readonly muted = signal(false);
  readonly blocked = signal(false);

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

    audio.addEventListener('play', () => this.playing.set(true));
    audio.addEventListener('pause', () => this.playing.set(false));

    if (!mutedPref) {
      this.tryPlay();
    }
  }

  setStorefrontActive(active: boolean): void {
    this.storefrontActive = active;
    if (!this.audio) return;
    if (!active) {
      this.audio.pause();
      return;
    }
    if (!this.muted()) {
      this.tryPlay();
    }
  }

  toggleMute(): void {
    if (!this.audio) this.init();
    if (!this.audio) return;

    const next = !this.audio.muted;
    this.audio.muted = next;
    this.muted.set(next);
    localStorage.setItem(MUTE_KEY, next ? '1' : '0');

    if (next) {
      this.audio.pause();
    } else if (this.storefrontActive) {
      this.tryPlay(true);
    }
  }

  private tryPlay(fromGesture = false): void {
    if (!this.audio || !this.storefrontActive || this.audio.muted) return;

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
    this.tryPlay(true);
  };
}
