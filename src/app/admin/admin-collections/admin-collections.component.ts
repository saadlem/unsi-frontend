import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';
import { ApiService } from '../../services/api.service';
import { AdminToastService } from '../../services/admin-toast.service';
import { ProductService } from '../../services/product.service';
import { CollectionService } from '../../services/collection.service';

interface PiecePick {
  product_id: number;
  quantity: number;
  name: string;
  image: string;
  stock: number;
  category: string;
}

@Component({
  selector: 'app-admin-collections',
  standalone: true,
  imports: [FormsModule, DecimalPipe],
  templateUrl: './admin-collections.component.html',
  styleUrl: './admin-collections.component.css'
})
export class AdminCollectionsComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(AdminToastService);
  private productService = inject(ProductService);
  private collectionService = inject(CollectionService);

  collections: any[] = [];
  pieces: any[] = [];
  showModal = false;
  editing: any = null;
  uploading = false;
  search = '';
  pieceSearch = '';

  form: any = this.emptyForm();
  families: { name: string; originalName: string; count: number; tagline: string; addId: number | null }[] = [];
  newFamilyName = '';

  ngOnInit(): void {
    this.load();
  }

  emptyForm() {
    return {
      name: '',
      family: '',
      serves: 0,
      description: '',
      details: '',
      price: 0,
      image: '',
      images: [] as string[],
      active: true,
      items: [] as PiecePick[]
    };
  }

  load(): void {
    this.collectionService.invalidate();
    this.api.adminGetCollections().subscribe({
      next: (rows) => (this.collections = rows || []),
      error: () => this.toast.error('Impossible de charger les collections')
    });
    this.loadFamilies();
    this.api.adminGetCollectionPieces().subscribe({
      next: (rows) => (this.pieces = rows || []),
      error: () => (this.pieces = [])
    });
  }

  loadFamilies(): void {
    this.api.getCollectionFamilies().subscribe({
      next: (rows) => {
        this.families = (Array.isArray(rows) ? rows : []).map((f: any) => ({
          name: String(f?.name || ''),
          originalName: String(f?.name || ''),
          count: Number(f?.count) || 0,
          tagline: String(f?.tagline || ''),
          addId: null
        }));
      },
      error: () => (this.families = [])
    });
  }

  familyCollections(family: { originalName: string }): any[] {
    return this.collections.filter((c) => String(c.family || '') === family.originalName);
  }

  availableCollections(family: { originalName: string }): any[] {
    const ids = new Set(this.familyCollections(family).map((c) => c.id));
    return this.collections.filter((c) => !ids.has(c.id));
  }

  createFamily(): void {
    const name = this.newFamilyName.trim();
    if (!name) return;
    this.api.adminCreateCollectionFamily({ name }).subscribe({
      next: () => {
        this.newFamilyName = '';
        this.toast.success('Famille créée');
        this.load();
      },
      error: (err) => this.toast.error(err?.error?.error || 'Création impossible')
    });
  }

  removeFamily(family: { originalName: string }): void {
    if (!confirm(`Supprimer la famille « ${family.originalName} » ? Les collections seront conservées sans famille.`)) return;
    this.api.adminDeleteCollectionFamily(family.originalName).subscribe({
      next: () => {
        this.toast.success('Famille supprimée');
        this.productService.invalidate();
        this.load();
      },
      error: (err) => this.toast.error(err?.error?.error || 'Suppression impossible')
    });
  }

  addToFamily(family: { originalName: string; addId: number | null }): void {
    const id = Number(family.addId);
    if (!id) return;
    this.api.adminAddCollectionToFamily(family.originalName, id).subscribe({
      next: () => {
        family.addId = null;
        this.toast.success('Collection ajoutée à la famille');
        this.productService.invalidate();
        this.load();
      },
      error: (err) => this.toast.error(err?.error?.error || 'Ajout impossible')
    });
  }

  removeFromFamily(family: { originalName: string }, collection: any): void {
    this.api.adminRemoveCollectionFromFamily(family.originalName, collection.id).subscribe({
      next: () => {
        this.toast.success('Collection retirée de la famille');
        this.productService.invalidate();
        this.load();
      },
      error: (err) => this.toast.error(err?.error?.error || 'Retrait impossible')
    });
  }

  saveFamily(family: { name: string; originalName: string; tagline: string }): void {
    const name = family.name.trim();
    if (!name) {
      this.toast.error('Le nom de la famille est obligatoire');
      return;
    }
    this.api.adminUpdateCollectionFamily(family.originalName, { name, tagline: family.tagline }).subscribe({
      next: () => {
        this.toast.success('Famille enregistrée');
        this.productService.invalidate();
        this.load();
      },
      error: (err) => this.toast.error(err?.error?.error || 'Enregistrement impossible')
    });
  }

  get filtered() {
    const q = this.search.trim().toLowerCase();
    if (!q) return this.collections;
    return this.collections.filter((c) => (c.name || '').toLowerCase().includes(q));
  }

  get availablePieces() {
    const q = this.pieceSearch.trim().toLowerCase();
    return this.pieces.filter((p) => !q || (p.name || '').toLowerCase().includes(q) || (p.category || '').toLowerCase().includes(q));
  }

  openAdd(): void {
    this.editing = null;
    this.form = this.emptyForm();
    this.showModal = true;
  }

  openEdit(col: any): void {
    this.editing = col;
    const images = Array.isArray(col.images) ? [...col.images] : [];
    const main = String(col.image || images[0] || '');
    this.form = {
      name: col.name || '',
      family: col.family || '',
      serves: Number(col.serves) || 0,
      description: col.description || '',
      details: col.details || '',
      price: Number(col.price) || 0,
      image: main,
      images: images.filter((u: string) => u && u !== main),
      active: col.active !== false,
      items: (col.items || []).map((it: any) => ({
        product_id: Number(it.product_id),
        quantity: Math.max(1, Number(it.quantity) || 1),
        name: it.name || '',
        image: it.image || '',
        stock: Number(it.stock) || 0,
        category: it.category || ''
      }))
    };
    this.showModal = true;
  }

  isPicked(id: number): boolean {
    return this.form.items.some((it: PiecePick) => it.product_id === id);
  }

  togglePiece(piece: any): void {
    const id = Number(piece.id);
    if (this.isPicked(id)) {
      this.form.items = this.form.items.filter((it: PiecePick) => it.product_id !== id);
      return;
    }
    this.form.items = [
      ...this.form.items,
      {
        product_id: id,
        quantity: 1,
        name: piece.name,
        image: piece.image,
        stock: Number(piece.stock) || 0,
        category: piece.category || ''
      }
    ];
  }

  updateQty(productId: number, qty: number): void {
    this.form.items = this.form.items.map((it: PiecePick) =>
      it.product_id === productId ? { ...it, quantity: Math.max(1, Math.min(99, Number(qty) || 1)) } : it
    );
  }

  removePiece(productId: number): void {
    this.form.items = this.form.items.filter((it: PiecePick) => it.product_id !== productId);
  }

  piecesTotal(): number {
    return this.form.items.reduce((sum: number, it: PiecePick) => sum + (Number(it.quantity) || 0), 0);
  }

  canBuildCount(): number {
    if (!this.form.items.length) return 0;
    return Math.min(...this.form.items.map((it: PiecePick) => Math.floor((Number(it.stock) || 0) / Math.max(1, Number(it.quantity) || 1))));
  }

  galleryImages(): string[] {
    const main = String(this.form.image || '').trim();
    const extras = Array.isArray(this.form.images)
      ? this.form.images.map((u: string) => String(u || '').trim()).filter(Boolean)
      : [];
    return [main, ...extras.filter((u: string) => u !== main)].filter(Boolean);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length || this.uploading) return;
    this.uploading = true;
    this.toast.info('Upload en cours…');
    this.api.uploadImage(input.files[0]).subscribe({
      next: (res) => {
        const list = Array.isArray(this.form.images) ? [...this.form.images] : [];
        if (res.url !== this.form.image && !list.includes(res.url)) list.push(res.url);
        this.form.images = list;
        if (!this.form.image) this.form.image = res.url;
        this.uploading = false;
        input.value = '';
        this.toast.success('Image uploadée');
      },
      error: () => {
        this.uploading = false;
        input.value = '';
        this.toast.error("Erreur lors de l'upload");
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
    if (!this.form.items.length) {
      this.toast.error('Choisissez au moins une pièce');
      return;
    }
    const payload = {
      name: this.form.name,
      family: this.form.family || '',
      serves: Number(this.form.serves) || 0,
      description: this.form.description,
      details: this.form.details,
      price: Number(this.form.price) || 0,
      image: this.form.image,
      images: this.galleryImages(),
      category: 'Collection',
      active: !!this.form.active,
      items: this.form.items.map((it: PiecePick) => ({ product_id: it.product_id, quantity: it.quantity }))
    };
    const req = this.editing
      ? this.api.adminUpdateCollection(this.editing.id, payload)
      : this.api.adminCreateCollection(payload);
    req.subscribe({
      next: () => {
        this.showModal = false;
        this.load();
        this.productService.invalidate();
        this.toast.success(this.editing ? 'Collection enregistrée' : 'Collection créée');
      },
      error: (err) => this.toast.error(err?.error?.error || 'Enregistrement impossible')
    });
  }

  remove(col: any): void {
    if (!confirm(`Supprimer la collection "${col.name}" ?`)) return;
    this.api.adminDeleteCollection(col.id).subscribe({
      next: () => {
        this.load();
        this.productService.invalidate();
        this.toast.success('Collection supprimée');
      },
      error: () => this.toast.error('Suppression impossible')
    });
  }
}
