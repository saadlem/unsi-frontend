import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface PageColors {
  title: string;
  text: string;
  accent: string;
  background: string;
}

export interface PageSectionSetting {
  id: string;
  enabled: boolean;
}

export interface PageSettings {
  slug: string;
  colors: PageColors;
  sections: PageSectionSetting[];
}

export const EMPTY_PAGE_COLORS: PageColors = {
  title: '',
  text: '',
  accent: '',
  background: ''
};

/**
 * Loads the admin-defined text overrides, page colors and section settings.
 * Everything is public to read and falls back to the static site content.
 */
@Injectable({ providedIn: 'root' })
export class PageCustomizationService {
  private http = inject(HttpClient);

  readonly textOverrides = signal<Record<string, string>>({});
  readonly pages = signal<Record<string, PageSettings>>({});

  constructor() {
    this.http.get<Record<string, string>>('/api/text-overrides').subscribe({
      next: (data) => this.textOverrides.set(data || {}),
      error: () => undefined
    });
    this.http.get<PageSettings[]>('/api/page-settings').subscribe({
      next: (rows) => {
        const map: Record<string, PageSettings> = {};
        for (const row of Array.isArray(rows) ? rows : []) {
          if (!row?.slug) continue;
          map[row.slug] = {
            slug: row.slug,
            colors: { ...EMPTY_PAGE_COLORS, ...(row.colors || {}) },
            sections: Array.isArray(row.sections) ? row.sections : []
          };
        }
        this.pages.set(map);
      },
      error: () => undefined
    });
  }

  /** Custom text for an i18n key, or undefined when the default applies. */
  text(key: string): string | undefined {
    return this.textOverrides()[key];
  }

  colors(slug: string): PageColors {
    return this.pages()[slug]?.colors || EMPTY_PAGE_COLORS;
  }

  sections(slug: string): PageSectionSetting[] {
    return this.pages()[slug]?.sections || [];
  }

  adminSaveTexts(overrides: Record<string, string>): Observable<Record<string, string>> {
    return this.http
      .put<Record<string, string>>('/api/admin/text-overrides', { overrides })
      .pipe(tap((data) => this.textOverrides.set(data || {})));
  }

  adminSavePage(
    slug: string,
    colors: PageColors,
    sections: PageSectionSetting[]
  ): Observable<PageSettings> {
    return this.http
      .put<PageSettings>(`/api/admin/page-settings/${slug}`, { colors, sections })
      .pipe(
        tap((row) => {
          if (!row?.slug) return;
          this.pages.set({
            ...this.pages(),
            [row.slug]: {
              slug: row.slug,
              colors: { ...EMPTY_PAGE_COLORS, ...(row.colors || {}) },
              sections: Array.isArray(row.sections) ? row.sections : []
            }
          });
        })
      );
  }
}
