import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { HomeLayout, HomeLayoutService, HomeSection } from '../../services/home-layout.service';
import { CollectionService } from '../../services/collection.service';
import { Collection, Product } from '../../models/product.model';
import { ProductService } from '../../services/product.service';
import { ProductCardComponent } from '../../components/product-card/product-card.component';
import { RevealDirective } from '../../directives/reveal.directive';
import { ImgSkeletonDirective } from '../../directives/img-skeleton.directive';

interface SiteStatus {
  mode: string;
  title: string;
  message: string;
  icon: string;
  color: string;
}

interface HomeCategoryCard {
  image: string;
  title: string;
  link: string;
  queryParams?: Record<string, string>;
}

const MODE_CONFIG: Record<string, { title: string; subtitle: string; icon: string; color: string; bg: string }> = {
  maintenance: { title: 'Site en maintenance', subtitle: 'Nous revenons très bientôt', icon: '🔧', color: '#F57F17', bg: '#FFF8E1' },
  coming_soon: { title: 'Bientôt disponible', subtitle: 'Quelque chose d\'incroyable arrive', icon: '🚀', color: '#B83258', bg: '#FFE4EE' },
  vacation: { title: 'En vacances', subtitle: 'Nous serons de retour bientôt', icon: '🏖️', color: '#B83258', bg: '#FFF0F5' }
};

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, RevealDirective, ImgSkeletonDirective, ProductCardComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
  private api = inject(ApiService);
  private home = inject(HomeLayoutService);
  private collectionService = inject(CollectionService);
  private productService = inject(ProductService);

  /** Admin draft. When set, the page renders this layout instead of the saved one. */
  @Input() preview = false;
  @Input() layoutOverride: HomeLayout | null = null;
  @Input() set previewSlide(index: number) {
    const n = this.slides().length;
    if (!n) return;
    this.slideIndex.set(Math.min(Math.max(index || 0, 0), n - 1));
  }

  status = signal<SiteStatus | null>(null);
  private bg = signal('#FFF7FB');
  slideIndex = signal(0);
  dynamicCategories = signal<HomeCategoryCard[]>([]);
  publishedCollections = signal<Collection[]>([]);
  allProducts = signal<Product[]>([]);
  familyTaglines = signal<Record<string, string>>({});
  familyOrder = signal<string[]>([]);

  features = [
    { title: 'Livraison rapide', desc: 'Partout au Maroc', icon: 'truck' },
    { title: 'Paiement à la livraison', desc: 'En espèces à la réception', icon: 'shield' },
    { title: 'Produits sélectionnés', desc: 'Avec soin', icon: 'leaf' },
    { title: 'Service client', desc: 'À votre écoute', icon: 'heart' }
  ];

  page(): HomeLayout {
    return this.layoutOverride ?? this.home.layout();
  }

  ngOnInit(): void {
    if (!this.preview) this.home.load().subscribe();
    this.loadCategories();
    this.loadCollections();
    this.loadProducts();
    this.loadCollectionFamilies();
    if (this.preview) return;

    if (typeof window !== 'undefined') {
      const w = window as any;
      if (w.__SITE_STATUS) {
        this.status.set(w.__SITE_STATUS);
        return;
      }
    }
    this.api.getSiteStatus().subscribe({
      next: (res: any) => {
        if (res && res.mode !== 'live') {
          const cfg = MODE_CONFIG[res.mode];
          if (cfg) {
            this.status.set({
              mode: res.mode,
              title: res.title || cfg.title,
              message: res.message || cfg.subtitle,
              icon: cfg.icon,
              color: cfg.color
            });
            this.bg.set(cfg.bg);
          }
        }
      },
      error: () => undefined
    });
  }

  private loadCategories(): void {
    this.api.getCategories().subscribe({
      next: (rows: any[]) => {
        const dynamic = (Array.isArray(rows) ? rows : [])
          .map((c: any) => {
            const name = String(c?.name || '').trim();
            if (!name) return null;
            return {
              image: String(c?.image || '').trim(),
              title: name,
              link: '/products',
              queryParams: { category: name }
            } as HomeCategoryCard;
          })
          .filter((c): c is HomeCategoryCard => !!c);
        this.dynamicCategories.set(dynamic);
      },
      error: () => this.dynamicCategories.set([])
    });
  }

  private loadCollectionFamilies(): void {
    this.api.getCollectionFamilies().subscribe({
      next: (rows: any[]) => {
        const taglines: Record<string, string> = {};
        const order: string[] = [];
        for (const row of Array.isArray(rows) ? rows : []) {
          const name = String(row?.name || '').trim();
          if (!name) continue;
          order.push(name);
          if (row?.tagline) taglines[name] = String(row.tagline);
        }
        this.familyTaglines.set(taglines);
        this.familyOrder.set(order);
      },
      error: () => undefined
    });
  }

  private loadProducts(): void {
    this.productService.getProducts().subscribe({
      next: (rows) => this.allProducts.set(rows || []),
      error: () => this.allProducts.set([])
    });
  }

  private loadCollections(): void {
    this.collectionService.getCollections().subscribe({
      next: (rows) => this.publishedCollections.set((rows || []).filter((c) => c.active !== false)),
      error: () => this.publishedCollections.set([])
    });
  }

  getStatusBg(): string {
    return this.bg();
  }

  slides() {
    return this.page().hero_slides;
  }

  categoryCards(): HomeCategoryCard[] {
    const dynamic = this.dynamicCategories();
    if (dynamic.length) return dynamic;
    return (this.page().categories || []).map((c) => ({
      image: c.image || '',
      title: c.title || '',
      link: c.link || '/products'
    }));
  }

  activeSlide() {
    const list = this.slides();
    if (!list.length) return null;
    return list[this.slideIndex() % list.length];
  }

  prevSlide(): void {
    const n = this.slides().length;
    if (!n) return;
    this.slideIndex.set((this.slideIndex() - 1 + n) % n);
  }

  nextSlide(): void {
    const n = this.slides().length;
    if (!n) return;
    this.slideIndex.set((this.slideIndex() + 1) % n);
  }

  goSlide(i: number): void {
    this.slideIndex.set(i);
  }

  /** Products selected in admin for the "Coup de cœur" section, in order. */
  featuredProducts(section: HomeSection): Product[] {
    const ids = section.product_ids || [];
    if (!ids.length) return [];
    const byId = new Map(this.allProducts().filter((p) => !p.isBundle).map((p) => [p.id, p]));
    return ids.map((id) => byId.get(Number(id))).filter((p): p is Product => !!p);
  }

  collections() {
    return this.publishedCollections();
  }

  /** Published collections grouped by family, each family sorted by number of people. */
  collectionFamilies(): { family: string; collections: Collection[] }[] {
    const groups = new Map<string, Collection[]>();
    for (const collection of this.publishedCollections()) {
      const family = String(collection.family || '').trim() || 'Collections';
      if (!groups.has(family)) groups.set(family, []);
      groups.get(family)!.push(collection);
    }
    const order = this.familyOrder();
    return [...groups.entries()]
      .map(([family, collections]) => ({
        family,
        collections: [...collections].sort(
          (a, b) => this.servesOf(a) - this.servesOf(b) || this.piecesCount(a) - this.piecesCount(b)
        )
      }))
      .sort((a, b) => {
        const indexA = order.indexOf(a.family);
        const indexB = order.indexOf(b.family);
        return (indexA === -1 ? 999 : indexA) - (indexB === -1 ? 999 : indexB) || a.family.localeCompare(b.family);
      });
  }

  familyTagline(family: string): string {
    return this.familyTaglines()[family] || '';
  }

  servesOf(collection: Collection): number {
    const stored = Number(collection.serves) || 0;
    if (stored > 0) return stored;
    const match = /(\d+)\s*personnes?/i.exec(collection.name || '');
    return match ? Number(match[1]) : 0;
  }

  piecesCount(collection: Collection): number {
    return (collection.items || []).reduce(
      (sum, item) => sum + (Number(item.quantity) || 0),
      0
    );
  }

  unitValue(collection: Collection): number {
    return (collection.items || []).reduce(
      (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 0),
      0
    );
  }

  savings(collection: Collection): number {
    return Math.max(0, this.unitValue(collection) - (Number(collection.price) || 0));
  }

  isExternal(link: string): boolean {
    return /^https?:\/\//i.test(link || '');
  }
}
