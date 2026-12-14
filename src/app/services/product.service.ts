import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';
import { Product, ProductKind } from '../models/product.model';

export type { Product, ProductKind };

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private http = inject(HttpClient);
  private apiUrl = '/api/products';
  private products$?: Observable<Product[]>;

  /** Clear cache after admin product CRUD. */
  invalidate(): void {
    this.products$ = undefined;
  }

  getProducts(): Observable<Product[]> {
    if (!this.products$) {
      this.products$ = this.http.get<any[]>(this.apiUrl).pipe(
        map((list) => (Array.isArray(list) ? list : []).map((p) => this.normalize(p))),
        catchError(() => of([])),
        shareReplay({ bufferSize: 1, refCount: false })
      );
    }
    return this.products$;
  }

  getProductById(id: number): Observable<Product | undefined> {
    return this.getProducts().pipe(map((list) => list.find((p) => p.id === id)));
  }

  getCategories(): Observable<string[]> {
    return this.getProducts().pipe(
      map((list) => [...new Set(list.map((p) => p.category).filter(Boolean))])
    );
  }

  getProductsByCategory(category: string): Observable<Product[]> {
    return this.getProducts().pipe(
      map((list) => list.filter((p) => p.category === category))
    );
  }

  searchProducts(term: string): Observable<Product[]> {
    const q = term.trim().toLowerCase();
    return this.getProducts().pipe(
      map((list) => {
        if (!q) return list;
        return list.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q)
        );
      })
    );
  }

  private normalize(p: any): Product {
    const stock = Number(p?.stock) || 0;
    const image = p?.image || p?.image_url || '';
    const images = this.normalizeImages(p?.images ?? p?.images_json, image);
    return {
      id: Number(p?.id),
      name: p?.name || '',
      description: p?.description || '',
      details: p?.details || '',
      price: Number(p?.price) || 0,
      image: image || images[0] || '',
      images,
      category: p?.category || 'Table',
      kind: this.normalizeKind(p?.kind ?? p?.product_type ?? p?.type),
      rating: Number(p?.rating) || 0,
      stock,
      inStock: p?.inStock ?? stock > 0
    };
  }

  private normalizeImages(value: unknown, cover: string): string[] {
    let list: string[] = [];
    if (Array.isArray(value)) {
      list = value.map((u) => String(u || '').trim()).filter(Boolean);
    } else if (typeof value === 'string') {
      const raw = value.trim();
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            list = parsed.map((u) => String(u || '').trim()).filter(Boolean);
          } else if (raw.startsWith('http') || raw.startsWith('/')) {
            list = [raw];
          }
        } catch {
          if (raw.startsWith('http') || raw.startsWith('/')) list = [raw];
        }
      }
    }
    const main = String(cover || '').trim();
    const extras = list.filter((u) => u && u !== main);
    const first = main || extras[0] || '';
    return [first, ...extras.filter((u) => u !== first)].filter(Boolean);
  }

  private normalizeKind(value: unknown): ProductKind {
    const raw = String(value || '').toLowerCase().trim();
    if (raw === 'collection' || raw === 'collections' || raw === 'set' || raw === 'coffret') {
      return 'collection';
    }
    return 'unique';
  }
}
