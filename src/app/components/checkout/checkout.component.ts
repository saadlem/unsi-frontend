import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { CartService } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';
import { DiscountService } from '../../services/discount.service';
import { CustomerInfo } from '../../models/product.model';
import {
  FREE_SHIPPING_THRESHOLD,
  calcShipping,
  findSenditRate,
  SENDIT_ALL_RATES,
  type SenditRate
} from '../../data/sendit-tarifs';
import { ApiService } from '../../services/api.service';
import { ImgSkeletonDirective } from '../../directives/img-skeleton.directive';
import { PageThemeDirective } from '../../directives/page-theme.directive';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [RouterLink, FormsModule, DecimalPipe, TranslatePipe, ImgSkeletonDirective, PageThemeDirective],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.css'
})
export class CheckoutComponent {
  cartService = inject(CartService);
  private orderService = inject(OrderService);
  private discountService = inject(DiscountService);
  private router = inject(Router);
  private api = inject(ApiService);

  cities: SenditRate[] = [...SENDIT_ALL_RATES];
  readonly freeShippingFrom = FREE_SHIPPING_THRESHOLD;
  cityQuery = '';
  cityOpen = false;

  customer: CustomerInfo = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    zipCode: ''
  };

  discountCode = '';
  appliedDiscount = signal<{ code: string; type: string; value: number; amount: number } | null>(null);
  discountError = signal('');
  applyingDiscount = false;
  submitted = false;
  submitting = false;

  constructor() {
    this.api.getShippingRates().subscribe({
      next: (rows: any[]) => {
        if (Array.isArray(rows) && rows.length) {
          this.cities = rows
            .map((r: any) => ({
              city: String(r.city || ''),
              cityAr: String(r.cityAr || r.city_ar || ''),
              price: Number(r.price) || 35,
              delay: String(r.delay || r.delay_label || '24h – 96h')
            }))
            .filter((r: SenditRate) => r.city);
        }
      },
      error: () => {}
    });
  }

  get filteredCities(): SenditRate[] {
    const q = this.normalize(this.cityQuery || this.customer.city);
    if (!q) return this.cities.slice(0, 80);
    return this.cities
      .filter((r) => {
        const hay = this.normalize(r.city + ' ' + (r.cityAr || ''));
        return hay.includes(q);
      })
      .slice(0, 80);
  }

  private normalize(value: string): string {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  onCityInput(value: string): void {
    this.cityQuery = value;
    this.customer.city = value;
    this.cityOpen = true;
  }

  selectCity(rate: SenditRate): void {
    this.customer.city = rate.city;
    this.cityQuery = rate.city;
    this.cityOpen = false;
  }

  onCityFocus(): void {
    this.cityOpen = true;
    if (!this.cityQuery) this.cityQuery = this.customer.city || '';
  }

  closeCityDropdownLater(): void {
    setTimeout(() => (this.cityOpen = false), 150);
  }

  get subtotal(): number {
    return this.cartService.total();
  }

  get discountAmount(): number {
    return this.appliedDiscount()?.amount || 0;
  }

  get selectedRate() {
    return findSenditRate(this.customer.city, this.cities);
  }

  get shipping(): number {
    const afterDiscount = Math.max(0, this.subtotal - this.discountAmount);
    return calcShipping(this.customer.city, afterDiscount, this.cities);
  }

  get shippingIsFree(): boolean {
    return !!this.customer.city && this.shipping === 0 && this.subtotal - this.discountAmount >= FREE_SHIPPING_THRESHOLD;
  }

  get finalTotal(): number {
    return Math.max(0, this.subtotal - this.discountAmount) + this.shipping;
  }

  applyDiscount(): void {
    if (!this.discountCode.trim()) return;
    this.applyingDiscount = true;
    this.discountError.set('');
    this.discountService.validate(this.discountCode, this.subtotal).subscribe({
      next: (res) => {
        this.appliedDiscount.set(res.discount);
        this.applyingDiscount = false;
      },
      error: (err) => {
        this.discountError.set(err.error?.error || 'Code invalide');
        this.appliedDiscount.set(null);
        this.applyingDiscount = false;
      }
    });
  }

  removeDiscount(): void {
    this.appliedDiscount.set(null);
    this.discountCode = '';
    this.discountError.set('');
  }

  onSubmit(): void {
    this.submitted = true;
    if (!this.isValid() || this.submitting) return;

    this.submitting = true;
    this.orderService
      .createOrder(
        this.cartService.items(),
        this.finalTotal,
        this.customer,
        this.appliedDiscount()?.code,
        this.shipping
      )
      .subscribe({
        next: (res) => {
          this.cartService.clearCart();
          this.router.navigate(['/order-confirmation'], {
            queryParams: { id: res.order.id }
          });
        },
        error: () => {
          this.submitting = false;
          alert('Failed to place order. Please try again.');
        }
      });
  }

  isValidEmail(value: string): boolean {
    const v = value.trim();
    if (!v) return true;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  }

  isValid(): boolean {
    return !!(
      this.customer.firstName.trim() &&
      this.customer.lastName.trim() &&
      this.isValidEmail(this.customer.email) &&
      this.customer.phone.trim() &&
      this.customer.address.trim() &&
      this.customer.city.trim() &&
      findSenditRate(this.customer.city, this.cities) &&
      this.customer.zipCode.trim()
    );
  }
}
