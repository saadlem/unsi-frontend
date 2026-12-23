import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient, private auth: AuthService) {}

  private getAuthHeaders(): HttpHeaders {
    const token = this.auth.getToken();
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }

  // Public
  getProducts(category?: string, search?: string): Observable<any[]> {
    let params: any = {};
    if (category && category !== 'All') params.category = category;
    if (search) params.search = search;
    return this.http.get<any[]>(`${this.apiUrl}/products`, { params });
  }

  getProductById(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/products/${id}`);
  }

  createOrder(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/orders`, data);
  }

  // Admin - Products
  adminGetProducts(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/admin/products`, { headers: this.getAuthHeaders() });
  }

  adminCreateProduct(product: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/admin/products`, product, { headers: this.getAuthHeaders() });
  }

  adminUpdateProduct(id: number, product: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/admin/products/${id}`, product, { headers: this.getAuthHeaders() });
  }

  adminUpdateStock(id: number, stock: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/admin/products/${id}/stock`, { stock }, { headers: this.getAuthHeaders() });
  }

  adminDeleteProduct(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/admin/products/${id}`, { headers: this.getAuthHeaders() });
  }

  // Admin - Collections
  adminGetCollections(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/admin/collections`, { headers: this.getAuthHeaders() });
  }

  getCollectionFamilies(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/collection-families`);
  }

  adminCreateCollectionFamily(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/admin/collection-families`, data, { headers: this.getAuthHeaders() });
  }

  adminDeleteCollectionFamily(name: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/admin/collection-families/${encodeURIComponent(name)}`, { headers: this.getAuthHeaders() });
  }

  adminAddCollectionToFamily(name: string, collectionId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/admin/collection-families/${encodeURIComponent(name)}/collections`, { collectionId }, { headers: this.getAuthHeaders() });
  }

  adminRemoveCollectionFromFamily(name: string, collectionId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/admin/collection-families/${encodeURIComponent(name)}/collections/${collectionId}`, { headers: this.getAuthHeaders() });
  }

  adminUpdateCollectionFamily(name: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/admin/collection-families/${encodeURIComponent(name)}`, data, { headers: this.getAuthHeaders() });
  }

  adminGetCollectionPieces(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/admin/collection-pieces`, { headers: this.getAuthHeaders() });
  }

  adminCreateCollection(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/admin/collections`, data, { headers: this.getAuthHeaders() });
  }

  adminUpdateCollection(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/admin/collections/${id}`, data, { headers: this.getAuthHeaders() });
  }

  adminDeleteCollection(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/admin/collections/${id}`, { headers: this.getAuthHeaders() });
  }

  uploadImage(file: File): Observable<{ url: string }> {
    const formData = new FormData();
    formData.append('image', file);
    return this.http.post<{ url: string }>(`${this.apiUrl}/admin/upload`, formData, { headers: this.getAuthHeaders() });
  }

  adminSyncInstagram(): Observable<{
    ok: boolean;
    inserted?: number;
    total?: number;
    message?: string;
    source?: string;
  }> {
    return this.http.post<{
      ok: boolean;
      inserted?: number;
      total?: number;
      message?: string;
      source?: string;
    }>(`${this.apiUrl}/admin/instagram/sync`, {}, { headers: this.getAuthHeaders() });
  }

  // Categories
  getCategories(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/categories`);
  }

  adminGetCategories(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/admin/categories`, { headers: this.getAuthHeaders() });
  }

  adminCreateCategory(cat: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/admin/categories`, cat, { headers: this.getAuthHeaders() });
  }

  adminUpdateCategory(id: number, cat: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/admin/categories/${id}`, cat, { headers: this.getAuthHeaders() });
  }

  adminDeleteCategory(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/admin/categories/${id}`, { headers: this.getAuthHeaders() });
  }

  // Blog
  getBlogPosts(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/blog`);
  }

  getBlogPost(slug: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/blog/${slug}`);
  }

  adminGetBlogPosts(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/admin/blog`, { headers: this.getAuthHeaders() });
  }

  adminCreateBlogPost(post: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/admin/blog`, post, { headers: this.getAuthHeaders() });
  }

  adminUpdateBlogPost(id: number, post: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/admin/blog/${id}`, post, { headers: this.getAuthHeaders() });
  }

  adminDeleteBlogPost(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/admin/blog/${id}`, { headers: this.getAuthHeaders() });
  }

  // Admin - Orders
  adminGetOrders(status?: string): Observable<any[]> {
    let params: any = {};
    if (status && status !== 'all') params.status = status;
    return this.http.get<any[]>(`${this.apiUrl}/admin/orders`, { headers: this.getAuthHeaders(), params });
  }

  adminGetOrderStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/admin/orders/stats`, { headers: this.getAuthHeaders() });
  }

  trackVisit(path: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/visits`, { path });
  }

  adminGetVisitStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}/admin/visits/stats`, { headers: this.getAuthHeaders() });
  }

  adminGetOrder(id: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/admin/orders/${id}`, { headers: this.getAuthHeaders() });
  }

  adminUpdateOrder(id: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/admin/orders/${id}`, data, { headers: this.getAuthHeaders() });
  }

  adminDeleteOrder(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/admin/orders/${id}`, { headers: this.getAuthHeaders() });
  }

  getSiteStatus(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/site-status`);
  }

  // Shipping rates
  getShippingRates(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/shipping-rates`);
  }

  adminGetShippingRates(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/admin/shipping-rates`, { headers: this.getAuthHeaders() });
  }

  adminSaveShippingRates(rates: any[]): Observable<any> {
    return this.http.put(`${this.apiUrl}/admin/shipping-rates`, { rates }, { headers: this.getAuthHeaders() });
  }
}
