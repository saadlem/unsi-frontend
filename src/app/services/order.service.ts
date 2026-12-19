import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CartItem, CustomerInfo } from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private http = inject(HttpClient);
  private apiUrl = '/api/orders';

  createOrder(
    items: CartItem[],
    total: number,
    customer: CustomerInfo,
    discountCode?: string,
    shippingAmount = 0
  ): Observable<any> {
    const orderItems = items.map(item => ({
      productId: item.product.collectionId ? undefined : item.product.id,
      collectionId: item.product.collectionId,
      itemKind: item.product.collectionId ? 'collection' : 'product',
      productName: item.product.name,
      productImage: item.product.image,
      quantity: item.quantity,
      price: item.product.price
    }));

    return this.http.post(this.apiUrl, {
      items: orderItems,
      customer: {
        ...customer,
        email: (customer.email || '').trim()
      },
      discountCode: discountCode || null,
      shippingAmount: Number(shippingAmount) || 0,
      total
    });
  }
}
