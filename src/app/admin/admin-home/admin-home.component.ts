import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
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
  imports: [FormsModule],
  templateUrl: './admin-home.component.html',
  styleUrl: './admin-home.component.css'
})
export class AdminHomeComponent implements OnInit {
  private home = inject(HomeLayoutService);
  private api = inject(ApiService);
  private toast = inject(AdminToastService);

  form: HomeLayout = structuredClone(DEFAULT_HOME_LAYOUT);
  loading = true;
  saving = false;
  saved = false;
  uploading = false;
  syncingIg = false;
  error = '';
  previewSlide = 0;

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

  features = [
    { title: 'Livraison rapide', desc: 'Partout au Maroc' },
    { title: 'Paiement sécurisé', desc: 'En ligne ou à la livraison' },
    { title: 'Produits sélectionnés', desc: 'Avec soin' },
    { title: 'Service client', desc: 'À votre écoute' }
  ];

  ngOnInit(): void {
    this.load();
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

  activeSlide(): HomeSlide | null {
    const list = this.form.hero_slides || [];
    if (!list.length) return null;
    return list[Math.min(this.previewSlide, list.length - 1)];
  }

  visibleSections(): HomeSection[] {
    return (this.form.sections || []).filter((s) => s.enabled);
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
        ...DEFAULT_SLIDE_COLORS
      }
    ];
  }

  removeSlide(i: number): void {
    if (this.form.hero_slides.length <= 1) return;
    this.form.hero_slides = this.form.hero_slides.filter((_, idx) => idx !== i);
    this.previewSlide = Math.min(this.previewSlide, this.form.hero_slides.length - 1);
  }

  addCategory(): void {
    this.form.categories = [
      ...this.form.categories,
      { image: '', title: 'Nouvelle carte', link: '/products' }
    ];
    this.toast.success('Carte catégorie ajoutée — pensez à Enregistrer');
  }

  removeCategory(i: number): void {
    const label = this.form.categories[i]?.title || `Carte ${i + 1}`;
    if (!confirm(`Supprimer la carte « ${label} » ?`)) return;
    this.form.categories = this.form.categories.filter((_, idx) => idx !== i);
    this.toast.success('Carte retirée — pensez à Enregistrer');
  }

  moveCategory(i: number, dir: -1 | 1): void {
    const j = i + dir;
    if (j < 0 || j >= this.form.categories.length) return;
    const next = [...this.form.categories];
    [next[i], next[j]] = [next[j], next[i]];
    this.form.categories = next;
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
