import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  DEFAULT_HOME_LAYOUT,
  HomeColors,
  HomeLayout,
  HomeLayoutService,
  HomeLinkCard,
  HomeSlide
} from '../../services/home-layout.service';
import { ApiService } from '../../services/api.service';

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

  form: HomeLayout = structuredClone(DEFAULT_HOME_LAYOUT);
  loading = true;
  saving = false;
  saved = false;
  error = '';
  uploadingKey = '';

  colorFields: { key: keyof HomeColors; label: string }[] = [
    { key: 'hero_title', label: 'Hero — titre' },
    { key: 'hero_text', label: 'Hero — texte' },
    { key: 'hero_cta_bg', label: 'Hero — fond bouton' },
    { key: 'hero_cta_text', label: 'Hero — texte bouton' },
    { key: 'section_title', label: 'Sections — titres' },
    { key: 'section_text', label: 'Sections — textes' },
    { key: 'card_title', label: 'Cartes — titres' },
    { key: 'card_link', label: 'Cartes — liens' },
    { key: 'story_title', label: 'Univers — titre' },
    { key: 'story_text', label: 'Univers — texte' },
    { key: 'accent', label: 'Accent' }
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
      { image: '', title: '', subtitle: '', cta_label: 'Découvrir', cta_link: '/products' }
    ];
  }

  removeSlide(i: number): void {
    if (this.form.hero_slides.length <= 1) return;
    this.form.hero_slides = this.form.hero_slides.filter((_, idx) => idx !== i);
  }

  addCategory(): void {
    this.form.categories = [...this.form.categories, { image: '', title: '', link: '/products' }];
  }

  removeCategory(i: number): void {
    this.form.categories = this.form.categories.filter((_, idx) => idx !== i);
  }

  addCollection(): void {
    this.form.collections = [...this.form.collections, { image: '', title: '', link: '/products' }];
  }

  removeCollection(i: number): void {
    this.form.collections = this.form.collections.filter((_, idx) => idx !== i);
  }

  upload(event: Event, target: 'story_left' | 'story_right' | HomeSlide | HomeLinkCard, field: 'image' = 'image'): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    this.uploadingKey = String(Math.random());
    this.api.uploadImage(input.files[0]).subscribe({
      next: (res) => {
        if (target === 'story_left') this.form.story_left_image = res.url;
        else if (target === 'story_right') this.form.story_right_image = res.url;
        else (target as any)[field] = res.url;
        this.uploadingKey = '';
        input.value = '';
      },
      error: () => {
        this.uploadingKey = '';
        alert('Erreur lors de l’upload');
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
        setTimeout(() => (this.saved = false), 3000);
      },
      error: (err) => {
        this.saving = false;
        this.error = err?.status === 401
          ? 'Session expirée. Reconnectez-vous.'
          : 'Enregistrement impossible.';
      }
    });
  }
}
