import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe, SlicePipe } from '@angular/common';
import { ApiService } from '../../services/api.service';
import { ProductService } from '../../services/product.service';
import { AdminToastService } from '../../services/admin-toast.service';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [FormsModule, DecimalPipe, SlicePipe],
  templateUrl: './admin-products.component.html',
  styleUrl: './admin-products.component.css'
})
export class AdminProductsComponent implements OnInit {
  private api = inject(ApiService);
  private productService = inject(ProductService);
  private toast = inject(AdminToastService);
  products: any[] = [];
  categories: any[] = [];
  showModal = false;
  editingProduct: any = null;
  searchTerm = '';
  uploading = false;

  form: any = this.emptyForm();

  ngOnInit(): void {
    this.loadProducts();
    this.loadCategories();
  }

  emptyForm() {
    return {
      name: '',
      description: '',
      details: '',
      price: 0,
      image: '',
      images: [] as string[],
      category: 'Céramique',
      kind: 'unique',
      stock: 0
    };
  }

  loadProducts(): void {
    this.productService.invalidate();
    this.api.adminGetProducts().subscribe((p) => (this.products = p));
  }

  loadCategories(): void {
    this.api.adminGetCategories().subscribe((c) => (this.categories = c));
  }

  get filteredProducts(): any[] {
    if (!this.searchTerm) return this.products;
    const term = this.searchTerm.toLowerCase();
    return this.products.filter(
      (p) => p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term)
    );
  }

  galleryImages(): string[] {
    const main = String(this.form.image || '').trim();
    const extras = Array.isArray(this.form.images)
      ? this.form.images.map((u: string) => String(u || '').trim()).filter(Boolean)
      : [];
    return [main, ...extras.filter((u: string) => u !== main)].filter(Boolean);
  }

  openAddModal(): void {
    this.editingProduct = null;
    this.form = this.emptyForm();
    this.showModal = true;
  }

  openEditModal(product: any): void {
    this.editingProduct = product;
    const images = Array.isArray(product.images) ? [...product.images] : [];
    const main = String(product.image || images[0] || '');
    this.form = {
      ...product,
      details: product.details || '',
      image: main,
      images: images.filter((u: string) => u && u !== main),
      kind: product.kind === 'collection' ? 'collection' : 'unique'
    };
    this.showModal = true;
  }

  onFileSelected(event: Event, asGallery = false): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length || this.uploading) return;
    const file = input.files[0];
    this.uploading = true;
    this.toast.info('Upload en cours…');
    this.api.uploadImage(file).subscribe({
      next: (res) => {
        if (asGallery || this.form.image) {
          const list = Array.isArray(this.form.images) ? [...this.form.images] : [];
          if (res.url !== this.form.image && !list.includes(res.url)) {
            list.push(res.url);
          }
          this.form.images = list;
          if (!this.form.image) this.form.image = res.url;
        } else {
          this.form.image = res.url;
        }
        this.uploading = false;
        input.value = '';
        this.toast.success('Image uploadée');
      },
      error: () => {
        this.uploading = false;
        input.value = '';
        this.toast.error('Erreur lors de l’upload');
      }
    });
  }

  setCover(url: string): void {
    const current = String(this.form.image || '');
    if (!url || url === current) return;
    const extras = Array.isArray(this.form.images) ? [...this.form.images] : [];
    const nextExtras = extras.filter((u) => u !== url);
    if (current) nextExtras.unshift(current);
    this.form.image = url;
    this.form.images = nextExtras.filter((u, i, arr) => u && arr.indexOf(u) === i && u !== url);
  }

  removeImage(url: string): void {
    if (this.form.image === url) {
      const next = Array.isArray(this.form.images) ? [...this.form.images] : [];
      this.form.image = next.shift() || '';
      this.form.images = next;
      return;
    }
    this.form.images = (this.form.images || []).filter((u: string) => u !== url);
  }

  save(): void {
    const payload = {
      ...this.form,
      images: this.galleryImages()
    };
    delete payload.rating;
    if (this.editingProduct) {
      this.api.adminUpdateProduct(this.editingProduct.id, payload).subscribe({
        next: () => {
          this.showModal = false;
          this.loadProducts();
          this.toast.success('Produit enregistré');
        },
        error: () => this.toast.error('Enregistrement impossible')
      });
    } else {
      this.api.adminCreateProduct(payload).subscribe({
        next: () => {
          this.showModal = false;
          this.loadProducts();
          this.toast.success('Produit ajouté');
        },
        error: () => this.toast.error('Création impossible')
      });
    }
  }

  updateStock(product: any, stock: number): void {
    this.api.adminUpdateStock(product.id, stock).subscribe(() => this.loadProducts());
  }

  deleteProduct(product: any): void {
    if (confirm(`Supprimer "${product.name}" ?`)) {
      this.api.adminDeleteProduct(product.id).subscribe(() => this.loadProducts());
    }
  }
}
