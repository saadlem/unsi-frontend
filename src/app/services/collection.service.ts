import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, shareReplay, tap } from 'rxjs';
import { Collection, CollectionItem } from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class CollectionService {
  private http = inject(HttpClient);
  private apiUrl = '/api/collections';
  private collections$?: Observable<Collection[]>;

  readonly collections = signal<Collection[]>([]);

  invalidate(): void {
    this.collections$ = undefined;
  }

  getCollections(): Observable<Collection[]> {
    if (!this.collections$) {
      this.collections$ = this.http.get<any[]>(this.apiUrl).pipe(
        map((list) => (Array.isArray(list) ? list : []).map((c) => this.normalize(c))),
        tap((list) => this.collections.set(list)),
        catchError(() => {
          this.collections.set([]);
          return of([]);
        }),
        shareReplay({ bufferSize: 1, refCount: false })
      );
    }
    return this.collections$;
  }

  getCollectionById(id: number): Observable<Collection | undefined> {
    return this.getCollections().pipe(
      map((list) => list.find((c) => c.id === id))
    );
  }

  normalize(c: any): Collection {
    const rawItems: any[] = Array.isArray(c?.items) ? c.items : [];
    const items: CollectionItem[] = rawItems.map((it) => ({
      product_id: Number(it?.product_id ?? it?.productId ?? 0),
      quantity: Math.max(1, Number(it?.quantity) || 1),
      name: String(it?.name || ''),
      image: String(it?.image || ''),
      price: Number(it?.price) || 0,
      stock: Math.max(0, Number(it?.stock) || 0),
      category: String(it?.category || ''),
      inStock: it?.inStock !== false && Number(it?.stock) > 0
    }));
    const images = this.normalizeImages(c?.images, c?.image);
    const stock = items.length
      ? Math.min(...items.map((it) => Math.floor(it.stock / Math.max(1, it.quantity))))
      : 0;
    return {
      id: Number(c?.id),
      name: String(c?.name || ''),
      description: String(c?.description || ''),
      details: String(c?.details || ''),
      price: Number(c?.price) || 0,
      image: images[0] || '',
      images,
      category: String(c?.category || 'Collection'),
      family: String(c?.family || ''),
      serves: Math.max(0, Number(c?.serves) || 0),
      active: c?.active !== false,
      items,
      pieces_count: items.reduce((sum, it) => sum + it.quantity, 0),
      stock: Math.max(0, stock),
      inStock: stock > 0 && c?.active !== false
    };
  }

  private normalizeImages(value: unknown, cover: unknown): string[] {
    let list: string[] = [];
    if (Array.isArray(value)) {
      list = value.map((u) => String(u || '').trim()).filter(Boolean);
    } else if (typeof value === 'string' && value.trim()) {
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) list = parsed.map((u) => String(u || '').trim()).filter(Boolean);
      } catch {
        if (value.startsWith('http') || value.startsWith('/')) list = [value];
      }
    }
    const main = String(cover || '').trim();
    const first = main || list[0] || '';
    return [first, ...list.filter((u) => u && u !== first)].filter(Boolean);
  }
}
