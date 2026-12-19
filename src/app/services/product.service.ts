import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, forkJoin, map, of, shareReplay } from 'rxjs';
import { Collection, Product, ProductKind } from '../models/product.model';
import { CollectionService } from './collection.service';

export type { Product, ProductKind };

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private http = inject(HttpClient);
  private collectionsService = inject(CollectionService);
  private apiUrl = '/api/products';
  private products$?: Observable<Product[]>;

  /** Clear cache after admin product CRUD. */
  invalidate(): void {
    this.products$ = undefined;
    this.collectionsService.invalidate();
  }

  getProducts(): Observable<Product[]> {
    if (!this.products$) {
      this.products$ = forkJoin({
        products: this.http.get<any[]>(this.apiUrl).pipe(catchError(() => of([]))),
        collections: this.collectionsService.getCollections()
      }).pipe(
        map(({ products, collections }) => {
          const list = (Array.isArray(products) ? products : []).map((p) => this.normalize(p));
          const bundles = collections.map((c) => this.collectionToProduct(c));
          // Once real collections exist, retire the old flat "collection" products.
          const base = bundles.length
            ? list.filter((p) => p.kind !== 'collection')
            : list;
          return [...base, ...bundles];
        }),
        shareReplay({ bufferSize: 1, refCount: false })
      );
    }
    return this.products$;
  }

  private collectionToProduct(c: Collection): Product {
    return {
      id: c.id,
      name: c.name,
      description: c.description || '',
      details: c.details || '',
      price: c.price,
      image: c.image,
      images: c.images,
      category: c.category || 'Collection',
      kind: 'collection',
      stock: c.stock,
      inStock: c.inStock,
      collectionId: c.id,
      collectionItems: c.items,
      isBundle: true
    };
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
