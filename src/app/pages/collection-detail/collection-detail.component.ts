import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { Collection } from '../../models/product.model';
import { CollectionService } from '../../services/collection.service';
import { CartService } from '../../services/cart.service';
import { ProductService } from '../../services/product.service';
import { SeoService } from '../../services/seo.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-collection-detail',
  standalone: true,
  imports: [RouterLink, DecimalPipe, TranslatePipe],
  templateUrl: './collection-detail.component.html',
  styleUrl: './collection-detail.component.css'
})
export class CollectionDetailComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private collectionService = inject(CollectionService);
  private productService = inject(ProductService);
  private seo = inject(SeoService);
  cartService = inject(CartService);

  collection?: Collection;
  loading = true;
  quantity = 1;
  added = false;
  activeImage = '';
  private timer: ReturnType<typeof setInterval> | null = null;
  private paused = false;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.collectionService.getCollectionById(id).subscribe({
      next: (c) => {
        this.collection = c;
        this.loading = false;
        if (c) {
          this.activeImage = c.images[0] || c.image || '';
          this.startAuto();
          this.seo.updateTags({
            title: `${c.name} — Collection`,
            description: c.description || c.details || `Collection ${c.name} composée de ${c.pieces_count} pièces.`,
            image: c.image,
            url: `/collection/${c.id}`,
            type: 'product',
            keywords: `${c.name}, collection, UNSI, Maroc`
          });
        }
      },
      error: () => (this.loading = false)
    });
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  gallery(): string[] {
    if (!this.collection) return [];
    const imgs = this.collection.images?.length ? this.collection.images : [this.collection.image];
    return imgs.filter(Boolean);
  }

  selectImage(url: string): void {
    this.activeImage = url;
    this.startAuto();
  }

  pause(): void { this.paused = true; }
  resume(): void { this.paused = false; }

  private startAuto(): void {
    if (this.timer) clearInterval(this.timer);
    const imgs = this.gallery();
    if (imgs.length <= 1) return;
    this.timer = setInterval(() => {
      if (this.paused) return;
      const list = this.gallery();
      if (list.length <= 1) return;
      const idx = Math.max(0, list.indexOf(this.activeImage));
      this.activeImage = list[(idx + 1) % list.length];
    }, 3500);
  }

  detailParagraphs(): string[] {
    const raw = (this.collection?.details || '').trim();
    if (!raw) return [];
    return raw.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  }

  totalPieces(): number {
    return (this.collection?.items || []).reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
  }

  maxQty(): number {
    return Math.max(0, Number(this.collection?.stock) || 0);
  }

  increaseQty(): void {
    const max = this.maxQty();
    if (max && this.quantity >= max) return;
    this.quantity++;
  }

  decreaseQty(): void {
    if (this.quantity > 1) this.quantity--;
  }

  addToCart(): void {
    if (!this.collection || !this.collection.inStock) return;
    const product = this.productService['collectionToProduct']
      ? (this.productService as any).collectionToProduct(this.collection)
      : {
          id: this.collection.id,
          name: this.collection.name,
          description: this.collection.description,
          details: this.collection.details,
          price: this.collection.price,
          image: this.collection.image,
          images: this.collection.images,
          category: this.collection.category || 'Collection',
          kind: 'collection' as const,
          stock: this.collection.stock,
          inStock: this.collection.inStock,
          collectionId: this.collection.id,
          collectionItems: this.collection.items,
          isBundle: true
        };
    const max = this.maxQty();
    const qty = Math.max(1, Math.min(this.quantity, max || this.quantity));
    for (let i = 0; i < qty; i++) this.cartService.addToCart(product);
    this.added = true;
    setTimeout(() => (this.added = false), 2000);
  }
}
