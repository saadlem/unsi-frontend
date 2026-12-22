import { Injectable, computed, signal } from '@angular/core';

export type ConsentChoice = 'accepted' | 'declined';

const STORAGE_KEY = 'unsi_cookie_consent';

function readConsent(): ConsentChoice | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'accepted' || value === 'declined' ? value : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class CookieConsentService {
  private readonly initial = readConsent();

  readonly choice = signal<ConsentChoice | null>(this.initial);
  readonly visible = signal(this.initial === null);
  readonly accepted = computed(() => this.choice() === 'accepted');

  accept(): void {
    this.save('accepted');
  }

  decline(): void {
    this.save('declined');
  }

  private save(choice: ConsentChoice): void {
    this.choice.set(choice);
    this.visible.set(false);
    try {
      localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      // Storage unavailable: the choice only lasts for this session.
    }
  }
}
