import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { Product } from '../../models/product.model';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { SeoService } from '../../services/seo.service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { ImgSkeletonDirective } from '../../directives/img-skeleton.directive';
import { PageThemeDirective } from '../../directives/page-theme.directive';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [RouterLink, DecimalPipe, TranslatePipe, ImgSkeletonDirective, PageThemeDirective],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.css'
})
export class ProductDetailComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private productService = inject(ProductService);
  private seo = inject(SeoService);
  cartService = inject(CartService);

  product: Product | undefined;
  quantity = 1;
  added = false;
  loading = true;
  activeImage = '';
  private autoSlideTimer: ReturnType<typeof setInterval> | null = null;
  private autoSlidePaused = false;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.productService.getProductById(id).subscribe({
      next: (p) => {
        this.product = p as any;
        this.loading = false;
        if (this.product?.collectionId) {
          this.router.navigate(['/collection', this.product.collectionId], { replaceUrl: true });
          return;
        }
        if (this.product) {
          this.activeImage = this.gallery()[0] || this.product.image || '';
          this.startAutoSlide();
          const prod = this.product;
          const images = this.gallery().map((img) =>
            img.startsWith('http') ? img : `https://unsi.ma${img.startsWith('/') ? '' : '/'}${img}`
          );
          this.seo.updateTags({
            title: `${prod.name} — ${prod.price} MAD`,
            description: prod.description || prod.details || '',
            image: prod.image,
            url: `/product/${prod.id}`,
            type: 'product',
            keywords: `${prod.name}, ${prod.category}, UNSI, Maroc`,
            jsonLd: {
              '@context': 'https://schema.org',
              '@type': 'Product',
              name: prod.name,
              description: prod.description || prod.details,
              image: images.length ? images : undefined,
              sku: String(prod.id),
              brand: { '@type': 'Brand', name: 'UNSI' },
              category: prod.category,
              offers: {
                '@type': 'Offer',
                url: `https://unsi.ma/product/${prod.id}`,
                priceCurrency: 'MAD',
                price: prod.price,
                availability: prod.inStock
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
                itemCondition: 'https://schema.org/NewCondition'
              }
            }
          });
        }
      },
      error: () => (this.loading = false)
    });
  }

  ngOnDestroy(): void {
    this.stopAutoSlide();
  }

  gallery(): string[] {
    if (!this.product) return [];
    const list = Array.isArray(this.product.images) ? this.product.images : [];
    const main = this.product.image || '';
    return [main, ...list.filter((u) => u && u !== main)].filter(Boolean);
  }

  selectImage(url: string): void {
    this.activeImage = url;
    this.restartAutoSlide();
  }

  private startAutoSlide(): void {
    this.stopAutoSlide();
    const images = this.gallery();
    if (images.length <= 1) return;
    this.autoSlideTimer = setInterval(() => {
      if (this.autoSlidePaused) return;
      const imgs = this.gallery();
      if (imgs.length <= 1) return;
      const idx = Math.max(0, imgs.indexOf(this.activeImage));
      this.activeImage = imgs[(idx + 1) % imgs.length];
    }, 3500);
  }

  private stopAutoSlide(): void {
    if (this.autoSlideTimer) {
      clearInterval(this.autoSlideTimer);
      this.autoSlideTimer = null;
    }
  }

  private restartAutoSlide(): void {
    this.startAutoSlide();
  }

  pauseAutoSlide(): void {
    this.autoSlidePaused = true;
  }

  resumeAutoSlide(): void {
    this.autoSlidePaused = false;
  }

  detailParagraphs(): string[] {
    const raw = (this.product?.details || '').trim();
    if (!raw) return [];
    return raw.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  }

  increaseQty(): void {
    this.quantity++;
  }

  decreaseQty(): void {
    if (this.quantity > 1) this.quantity--;
  }

  addToCart(): void {
    if (!this.product) return;
    for (let i = 0; i < this.quantity; i++) {
      this.cartService.addToCart(this.product);
    }
    this.added = true;
    setTimeout(() => (this.added = false), 2000);
  }
}
