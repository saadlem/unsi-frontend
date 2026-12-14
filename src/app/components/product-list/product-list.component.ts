import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Location } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductService, Product, ProductKind } from '../../services/product.service';
import { ProductCardComponent } from '../product-card/product-card.component';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { SeoService } from '../../services/seo.service';
import { RevealDirective } from '../../directives/reveal.directive';

export type KindFilter = 'all' | ProductKind;

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [ProductCardComponent, TranslatePipe, RevealDirective],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.css'
})
export class ProductListComponent implements OnInit {
  private productService = inject(ProductService);
  private seo = inject(SeoService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private location = inject(Location);

  private allProducts = signal<Product[]>([]);
  categories = signal<string[]>(['All']);
  selectedCategory = signal('All');
  selectedKind = signal<KindFilter>('all');
  searchTerm = signal('');
  loaded = signal(false);

  kindFilters: { id: KindFilter; labelKey: string }[] = [
    { id: 'all', labelKey: 'products.all' },
    { id: 'unique', labelKey: 'products.unique' },
    { id: 'collection', labelKey: 'products.collections' }
  ];

  products = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    const cat = this.selectedCategory();
    const kind = this.selectedKind();
    // Collections are coming soon — keep grid empty while banner shows
    if (kind === 'collection') return [];
    return this.allProducts().filter((p) => {
      const matchKind = kind === 'all' || p.kind === kind;
      const matchCat = cat === 'All' || p.category === cat;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchKind && matchCat && matchSearch;
    });
  });

  ngOnInit(): void {
    if (typeof window !== 'undefined' && window.location.pathname.includes('/products')) {
      this.seo.updateTags({
        title: 'Nos produits',
        description: 'Découvrez les produits UNSI — pièces uniques et collections pour un quotidien plus chaleureux.',
        url: '/products',
        keywords: 'produits UNSI, pièces uniques, collections, céramique, déco maison, Maroc',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Nos produits — UNSI',
          url: 'https://unsi.ma/products',
          description: 'Pièces uniques et collections UNSI pour un quotidien plus chaleureux.'
        }
      });
    }

    this.route.queryParamMap.subscribe((params) => {
      const type = params.get('type');
      this.selectedKind.set(type === 'unique' || type === 'collection' ? type : 'all');
      const category = (params.get('category') || '').trim();
      if (category) this.selectedCategory.set(category);
    });

    this.productService.getProducts().subscribe((list) => {
      this.allProducts.set(list);
      const names = [...new Set(list.map((p) => p.category).filter(Boolean))];
      this.categories.set(['All', ...names]);
      const selected = this.selectedCategory();
      if (selected !== 'All' && !names.includes(selected)) {
        this.selectedCategory.set('All');
      }
      this.loaded.set(true);
    });
  }

  filterByKind(kind: KindFilter): void {
    this.selectedKind.set(kind);
    // Update URL without triggering router scroll-to-top
    const category = this.selectedCategory();
    const queryParams: Record<string, string> = {};
    if (kind !== 'all') queryParams['type'] = kind;
    if (category && category !== 'All') queryParams['category'] = category;
    const tree = this.router.createUrlTree([], {
      relativeTo: this.route,
      queryParams
    });
    this.location.replaceState(this.router.serializeUrl(tree));
  }

  filterByCategory(category: string): void {
    this.selectedCategory.set(category);
    const kind = this.selectedKind();
    const queryParams: Record<string, string> = {};
    if (kind !== 'all') queryParams['type'] = kind;
    if (category && category !== 'All') queryParams['category'] = category;
    const tree = this.router.createUrlTree([], {
      relativeTo: this.route,
      queryParams
    });
    this.location.replaceState(this.router.serializeUrl(tree));
  }

  onSearch(term: string): void {
    this.searchTerm.set(term);
  }
}
