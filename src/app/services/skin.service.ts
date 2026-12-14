import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

export type SiteSkin = 'none' | 'christmas' | 'ramadan' | 'eid_fitr' | 'eid_adha';

export const SITE_SKINS: SiteSkin[] = ['none', 'christmas', 'ramadan', 'eid_fitr', 'eid_adha'];

const LABELS: Record<SiteSkin, string> = {
  none: '',
  christmas: 'Joyeux Noël',
  ramadan: 'Ramadan Moubarak',
  eid_fitr: 'Aïd el-Fitr Moubarak',
  eid_adha: 'Aïd el-Adha Moubarak'
};

@Injectable({ providedIn: 'root' })
export class SkinService {
  private http = inject(HttpClient);
  private router = inject(Router);

  readonly skin = signal<SiteSkin>('none');

  init(): void {
    this.http.get<{ skin?: string }>('/api/site-skin').subscribe({
      next: (data) => {
        this.skin.set(normalizeSkin(data?.skin));
        this.applyToDocument();
      },
      error: () => this.applyToDocument()
    });

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => this.applyToDocument());
  }

  setSkin(skin: string): void {
    this.skin.set(normalizeSkin(skin));
    this.applyToDocument();
  }

  label(): string {
    return LABELS[this.skin()];
  }

  private applyToDocument(): void {
    if (typeof document === 'undefined') return;
    const path = this.router.url.split('?')[0];
    const studio = path.startsWith('/admin') || path.startsWith('/account');
    const active = !studio && this.skin() !== 'none' ? this.skin() : '';
    if (active) document.documentElement.dataset['skin'] = active;
    else delete document.documentElement.dataset['skin'];
  }
}

export function normalizeSkin(value: unknown): SiteSkin {
  const skin = String(value || 'none');
  return (SITE_SKINS as string[]).includes(skin) ? (skin as SiteSkin) : 'none';
}
