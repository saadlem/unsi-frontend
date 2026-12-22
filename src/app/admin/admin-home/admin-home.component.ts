import { AfterViewChecked, ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HomeComponent } from '../../pages/home/home.component';
import {
  DEFAULT_HOME_LAYOUT,
  DEFAULT_SECTION_COLORS,
  DEFAULT_SLIDE_COLORS,
  HomeLayout,
  HomeLayoutService,
  HomeLinkCard,
  HomeSection,
  SectionColors,
  SlideColors,
  HomeSlide
} from '../../services/home-layout.service';
import { ApiService } from '../../services/api.service';
import { AdminToastService } from '../../services/admin-toast.service';

@Component({
  selector: 'app-admin-home',
  standalone: true,
  imports: [FormsModule, HomeComponent, RouterLink],
  templateUrl: './admin-home.component.html',
  styleUrl: './admin-home.component.css'
})
export class AdminHomeComponent implements OnInit, AfterViewChecked, OnDestroy {
  private home = inject(HomeLayoutService);
  private api = inject(ApiService);
  private toast = inject(AdminToastService);
  private cdr = inject(ChangeDetectorRef);

  @ViewChild('frame') frame?: ElementRef<HTMLElement>;
  @ViewChild('canvas') canvas?: ElementRef<HTMLElement>;

  form: HomeLayout = structuredClone(DEFAULT_HOME_LAYOUT);
  loading = true;
  saving = false;
  saved = false;
  uploading = false;
  syncingIg = false;
  error = '';
  previewSlide = 0;
  catalogCategories: { id: number; name: string; image?: string; product_count?: number }[] = [];
  catalogCollections: { id: number; name: string; image?: string; pieces_count?: number; active?: boolean; inStock?: boolean }[] = [];
  catalogProducts: { id: number; name: string; image?: string; price?: number | string; category?: string; kind?: string }[] = [];
  featuredSearch = '';
  scale = 0.4;
  scaledHeight = 640;
  private previewObserver?: ResizeObserver;
  private observedCanvas?: HTMLElement;
  private fitQueued = false;

  slideColorFields: { key: keyof SlideColors; label: string }[] = [
    { key: 'title_color', label: 'Titre' },
    { key: 'text_color', label: 'Texte' },
    { key: 'cta_bg', label: 'Fond CTA' },
    { key: 'cta_text', label: 'Texte CTA' }
  ];

  sectionColorFields: { key: keyof SectionColors; label: string }[] = [
    { key: 'title_color', label: 'Titre' },
    { key: 'text_color', label: 'Texte' },
    { key: 'link_color', label: 'Lien' },
    { key: 'accent', label: 'Accent' },
    { key: 'card_title', label: 'Titre carte' },
    { key: 'card_link', label: 'Lien carte' }
  ];

  ngOnInit(): void {
    this.load();
    this.api.adminGetCategories().subscribe({
      next: (rows) => {
        this.catalogCategories = (Array.isArray(rows) ? rows : [])
          .map((cat) => ({
            id: Number(cat?.id),
            name: String(cat?.name || '').trim(),
            image: String(cat?.image || ''),
            product_count: Number(cat?.product_count || 0)
          }))
          .filter((cat) => cat.name);
      },
      error: () => {
        this.catalogCategories = [];
      }
    });
    this.api.adminGetProducts().subscribe({
      next: (rows) => {
        this.catalogProducts = (Array.isArray(rows) ? rows : [])
          .map((p: any) => ({
            id: Number(p?.id),
            name: String(p?.name || '').trim(),
            image: String(p?.image || ''),
            price: p?.price,
            category: String(p?.category || ''),
            kind: String(p?.kind || 'unique')
          }))
          .filter((p) => p.id && p.name);
      },
      error: () => {
        this.catalogProducts = [];
      }
    });
    this.api.adminGetCollections().subscribe({
      next: (rows) => {
        this.catalogCollections = (Array.isArray(rows) ? rows : [])
          .map((c: any) => ({
            id: Number(c?.id),
            name: String(c?.name || '').trim(),
            image: String(c?.image || ''),
            pieces_count: Number(c?.pieces_count || (Array.isArray(c?.items) ? c.items.length : 0) || 0),
            active: c?.active !== false,
            inStock: c?.inStock !== false
          }))
          .filter((c) => c.name);
      },
      error: () => {
        this.catalogCollections = [];
      }
    });
  }

  ngAfterViewChecked(): void {
    this.watchPreview();
  }

  ngOnDestroy(): void {
    this.previewObserver?.disconnect();
  }

  private watchPreview(): void {
    const canvas = this.canvas?.nativeElement;
    const frame = this.frame?.nativeElement;
    if (!canvas || !frame || canvas === this.observedCanvas) return;
    this.previewObserver?.disconnect();
    this.observedCanvas = canvas;
    this.previewObserver = new ResizeObserver(() => this.fitPreview());
    this.previewObserver.observe(canvas);
    this.previewObserver.observe(frame);
    this.fitPreview();
  }

  private fitPreview(): void {
    if (this.fitQueued) return;
    this.fitQueued = true;
    queueMicrotask(() => {
      this.fitQueued = false;
      const frame = this.frame?.nativeElement;
      const canvas = this.canvas?.nativeElement;
      if (!frame || !canvas) return;
      const scale = Math.min(1, Math.max(0.22, frame.clientWidth / 1200));
      const height = Math.max(1, Math.ceil(canvas.scrollHeight * scale));
      if (Math.abs(scale - this.scale) < 0.005 && Math.abs(height - this.scaledHeight) < 2) return;
      this.scale = scale;
      this.scaledHeight = height;
      this.cdr.detectChanges();
    });
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.home.load().subscribe({
      next: (data) => {
        this.form = structuredClone(data);
        this.previewSlide = 0;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.error = 'Impossible de charger le layout.';
      }
    });
  }

  addSlide(): void {
    this.form.hero_slides = [
      ...this.form.hero_slides,
      {
        image: '',
        title: '',
        subtitle: '',
        cta_label: 'Découvrir',
        cta_link: '/products',
        align: 'right',
        ...DEFAULT_SLIDE_COLORS
      }
    ];
  }

  removeSlide(i: number): void {
    if (this.form.hero_slides.length <= 1) return;
    this.form.hero_slides = this.form.hero_slides.filter((_, idx) => idx !== i);
    this.previewSlide = Math.min(this.previewSlide, this.form.hero_slides.length - 1);
  }

  addCollection(): void {
    this.form.collections = [
      ...this.form.collections,
      { image: '', title: 'Nouvelle collection', link: '/products' }
    ];
    this.toast.success('Collection ajoutée — pensez à Enregistrer');
  }

  removeCollection(i: number): void {
    const label = this.form.collections[i]?.title || `Collection ${i + 1}`;
    if (!confirm(`Supprimer « ${label} » ?`)) return;
    this.form.collections = this.form.collections.filter((_, idx) => idx !== i);
    this.toast.success('Collection retirée — pensez à Enregistrer');
  }

  moveCollection(i: number, dir: -1 | 1): void {
    const j = i + dir;
    if (j < 0 || j >= this.form.collections.length) return;
    const next = [...this.form.collections];
    [next[i], next[j]] = [next[j], next[i]];
    this.form.collections = next;
  }

  addSection(): void {
    const id = `custom_${Date.now()}`;
    this.form.sections = [
      ...this.form.sections,
      {
        id,
        type: 'custom',
        label: 'Nouvelle section',
        enabled: true,
        comingSoon: false,
        title: 'Nouvelle section',
        body: 'Texte de la section…',
        image: '',
        link: '',
        ...DEFAULT_SECTION_COLORS
      }
    ];
  }

  removeSection(i: number): void {
    this.form.sections = this.form.sections.filter((_, idx) => idx !== i);
  }

  moveSection(i: number, dir: -1 | 1): void {
    const j = i + dir;
    if (j < 0 || j >= this.form.sections.length) return;
    const copy = [...this.form.sections];
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
    this.form.sections = copy;
  }

  toggleSection(section: HomeSection, key: 'enabled' | 'comingSoon'): void {
    section[key] = !section[key];
  }

  isFeatured(section: HomeSection, productId: number): boolean {
    return (section.product_ids || []).includes(productId);
  }

  toggleFeatured(section: HomeSection, productId: number): void {
    const ids = section.product_ids || (section.product_ids = []);
    const index = ids.indexOf(productId);
    if (index >= 0) ids.splice(index, 1);
    else ids.push(productId);
  }

  filteredCatalogProducts(): { id: number; name: string; image?: string; price?: number | string; category?: string; kind?: string }[] {
    const term = this.featuredSearch.trim().toLowerCase();
    if (!term) return this.catalogProducts;
    return this.catalogProducts.filter((p) => p.name.toLowerCase().includes(term) || (p.category || '').toLowerCase().includes(term));
  }

  upload(event: Event, target: 'story_left' | 'story_right' | HomeSlide | HomeLinkCard | HomeSection, field: 'image' = 'image'): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length || this.uploading) return;
    this.uploading = true;
    this.toast.info('Upload en cours…');
    this.api.uploadImage(input.files[0]).subscribe({
      next: (res) => {
        if (target === 'story_left') this.form.story_left_image = res.url;
        else if (target === 'story_right') this.form.story_right_image = res.url;
        else (target as any)[field] = res.url;
        input.value = '';
        this.uploading = false;
        this.toast.success('Image uploadée');
      },
      error: () => {
        this.uploading = false;
        input.value = '';
        this.toast.error('Erreur lors de l’upload');
      }
    });
  }

  syncInstagram(): void {
    this.syncingIg = true;
    this.api.adminSyncInstagram().subscribe({
      next: (res) => {
        this.syncingIg = false;
        if (res?.ok) {
          this.toast.success(res.message || `Sync OK (${res.inserted || 0} nouveaux)`);
        } else {
          this.toast.error(res?.message || 'Sync Instagram impossible');
        }
      },
      error: (err) => {
        this.syncingIg = false;
        this.toast.error(err?.error?.message || 'Sync Instagram impossible');
      }
    });
  }

  save(): void {
    this.saving = true;
    this.saved = false;
    this.error = '';
    this.home.adminSave(this.form).subscribe({
      next: (data) => {
        this.form = structuredClone(data);
        this.saving = false;
        this.saved = true;
        this.toast.success('Accueil enregistré');
        setTimeout(() => (this.saved = false), 3000);
      },
      error: (err) => {
        this.saving = false;
        this.error = err?.status === 401
          ? 'Session expirée. Reconnectez-vous.'
          : 'Enregistrement impossible.';
        this.toast.error(this.error);
      }
    });
  }
}
