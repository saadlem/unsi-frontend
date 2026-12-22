import { Component, Input, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { Product } from '../../models/product.model';
import { CartService } from '../../services/cart.service';
import { WishlistService } from '../../services/wishlist.service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { Tilt3dDirective } from '../../directives/tilt-3d.directive';
import { ImgSkeletonDirective } from '../../directives/img-skeleton.directive';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [RouterLink, DecimalPipe, TranslatePipe, Tilt3dDirective, ImgSkeletonDirective],
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.css'
})
export class ProductCardComponent {
  @Input({ required: true }) product!: Product;
  cartService = inject(CartService);
  wishlistService = inject(WishlistService);
  added = false;

  /** Total pieces in a bundle collection (sum of item quantities), not distinct articles. */
  piecesCount(): number {
    return (this.product?.collectionItems || []).reduce((sum, item) => sum + (Number(item?.quantity) || 0), 0);
  }

  toggleWishlist(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.wishlistService.toggle(this.product.id);
  }

  addToCart(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.product?.inStock) return;
    this.cartService.addToCart(this.product);
    this.added = true;
    setTimeout(() => this.added = false, 1500);
  }
}
