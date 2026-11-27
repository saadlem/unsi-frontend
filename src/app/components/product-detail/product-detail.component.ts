import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { Product } from '../../models/product.model';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { SeoService } from '../../services/seo.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [RouterLink, DecimalPipe, TranslatePipe],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.css'
})
export class ProductDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private productService = inject(ProductService);
  private seo = inject(SeoService);
  cartService = inject(CartService);

  product: Product | undefined;
  quantity = 1;
  added = false;
  loading = true;
  activeImage = '';

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.productService.getProductById(id).subscribe({
      next: (p) => {
        this.product = p as any;
        this.loading = false;
        if (this.product) {
          this.activeImage = this.gallery()[0] || this.product.image || '';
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
              },
              aggregateRating: prod.rating
                ? {
                    '@type': 'AggregateRating',
                    ratingValue: prod.rating,
                    reviewCount: 1
                  }
                : undefined
            }
          });
        }
      },
      error: () => (this.loading = false)
    });
  }

  gallery(): string[] {
    if (!this.product) return [];
    const list = Array.isArray(this.product.images) ? this.product.images : [];
    const main = this.product.image || '';
    return [main, ...list.filter((u) => u && u !== main)].filter(Boolean);
  }

  selectImage(url: string): void {
    this.activeImage = url;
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
