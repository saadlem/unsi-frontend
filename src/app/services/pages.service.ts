import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, of, tap } from 'rxjs';

export interface SitePage {
  id?: number;
  slug: string;
  label: string;
  path: string;
  enabled: boolean;
  showInNav: boolean;
  showInFooter: boolean;
  sortOrder: number;
}

/** Pages shipped with the frontend until the CMS/API includes them. */
const LOCAL_PAGES: SitePage[] = [
  {
    slug: 'notre-histoire',
    label: 'Notre Histoire',
    path: '/notre-histoire',
    enabled: true,
    showInNav: true,
    showInFooter: true,
    sortOrder: 3
  }
];

function mergePages(apiPages: SitePage[]): SitePage[] {
  const list = (Array.isArray(apiPages) ? [...apiPages] : [])
    .filter((p) => !['livraison','paiement'].includes(p?.slug) && !['/livraison','/paiement'].includes(p?.path));
  const slugs = new Set(list.map((p) => p.slug));
  for (const page of LOCAL_PAGES) {
    if (!slugs.has(page.slug)) list.push(page);
  }
  return list;
}

@Injectable({
  providedIn: 'root'
})
export class PagesService {
  private http = inject(HttpClient);
  private loaded = signal(false);
  private pagesSignal = signal<SitePage[]>([]);

  readonly pages = this.pagesSignal.asReadonly();
  readonly ready = this.loaded.asReadonly();

  readonly navPages = computed(() =>
    this.pagesSignal()
      .filter((p) => p.enabled && p.showInNav)
      .sort((a, b) => a.sortOrder - b.sortOrder)
  );

  readonly footerPages = computed(() =>
    this.pagesSignal()
      .filter((p) => p.enabled && p.showInFooter)
      .sort((a, b) => a.sortOrder - b.sortOrder)
  );

  load(): Observable<SitePage[]> {
    return this.http.get<SitePage[]>('/api/pages').pipe(
      tap((pages) => {
        this.pagesSignal.set(mergePages(pages));
        this.loaded.set(true);
      }),
      catchError(() => {
        this.pagesSignal.set(mergePages([]));
        this.loaded.set(true);
        return of(mergePages([]));
      })
    );
  }

  ensureLoaded(): Observable<SitePage[]> {
    if (this.loaded()) return of(this.pagesSignal());
    return this.load();
  }

  isEnabled(slugOrPath: string): boolean {
    const pages = this.pagesSignal();
    if (!pages.length) return true; // fail-open until loaded / if API missing
    const key = slugOrPath.replace(/^\//, '');
    const page = pages.find(
      (p) => p.slug === key || p.path === slugOrPath || p.path === `/${key}`
    );
    if (!page) return true;
    return !!page.enabled;
  }

  adminList(): Observable<SitePage[]> {
    return this.http.get<SitePage[]>('/api/admin/pages');
  }

  adminSave(pages: SitePage[]): Observable<SitePage[]> {
    return this.http.put<SitePage[]>('/api/admin/pages', pages).pipe(
      tap((saved) => {
        this.pagesSignal.set(mergePages(Array.isArray(saved) ? saved : pages));
        this.loaded.set(true);
      })
    );
  }
}
