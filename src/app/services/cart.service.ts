import { Injectable, signal, computed } from '@angular/core';
import { Product, CartItem } from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class CartService {

  private cartItems = signal<CartItem[]>([]);

  items = this.cartItems.asReadonly();

  itemCount = computed(() =>
    this.cartItems().reduce((total, item) => total + item.quantity, 0)
  );

  total = computed(() =>
    this.cartItems().reduce((sum, item) => sum + (item.product.price * item.quantity), 0)
  );

  static keyFor(product: Product): string {
    return product.collectionId ? `c:${product.collectionId}` : `p:${product.id}`;
  }

  addToCart(product: Product): void {
    const key = CartService.keyFor(product);
    const items = this.cartItems();
    const existing = items.find((item) => item.key === key);

    if (existing) {
      this.cartItems.set(
        items.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item
        )
      );
    } else {
      this.cartItems.set([...items, { key, product, quantity: 1 }]);
    }
  }

  removeFromCart(key: string): void {
    this.cartItems.set(this.cartItems().filter((item) => item.key !== key));
  }

  updateQuantity(key: string, quantity: number): void {
    if (quantity <= 0) {
      this.removeFromCart(key);
      return;
    }
    this.cartItems.set(
      this.cartItems().map((item) =>
        item.key === key ? { ...item, quantity } : item
      )
    );
  }

  clearCart(): void {
    this.cartItems.set([]);
  }
}
