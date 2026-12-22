import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { CartService } from '../../services/cart.service';
import { ImgSkeletonDirective } from '../../directives/img-skeleton.directive';
import { PageThemeDirective } from '../../directives/page-theme.directive';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [RouterLink, DecimalPipe, TranslatePipe, ImgSkeletonDirective, PageThemeDirective],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.css'
})
export class CartComponent {
  cartService = inject(CartService);

  increase(key: string, currentQty: number): void {
    this.cartService.updateQuantity(key, currentQty + 1);
  }

  decrease(key: string, currentQty: number): void {
    this.cartService.updateQuantity(key, currentQty - 1);
  }

  remove(key: string): void {
    this.cartService.removeFromCart(key);
  }
}
