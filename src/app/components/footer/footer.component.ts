import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { PagesService } from '../../services/pages.service';
import { TranslateService } from '../../services/translate.service';
import { DEFAULT_INSTAGRAM, HomeLayoutService } from '../../services/home-layout.service';

type IgTile = { image: string; permalink: string };

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink, TranslatePipe, FormsModule],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.css'
})
export class FooterComponent implements OnInit {
  pagesService = inject(PagesService);
  private ts = inject(TranslateService);
  private http = inject(HttpClient);
  private home = inject(HomeLayoutService);
  private sanitizer = inject(DomSanitizer);

  email = '';
  status: 'idle' | 'loading' | 'success' | 'error' | 'invalid' = 'idle';
  readonly year = new Date().getFullYear();

  /** Live Instagram Graph posts when API is configured; empty → Accueil fallback. */
  private readonly igFeed = signal<IgTile[]>([]);

  readonly instagram = computed(() => this.home.layout().instagram || DEFAULT_INSTAGRAM);

  readonly instagramUrl = computed(() => {
    const handle = (this.instagram().handle || 'unsi.home').replace(/^@+/, '');
    return `https://www.instagram.com/${handle}/`;
  });

  readonly customEmbed = computed((): SafeHtml | null => {
    const html = (this.instagram().embed_html || '').trim();
    if (!html) return null;
    return this.sanitizer.bypassSecurityTrustHtml(html);
  });

  readonly igTiles = computed((): IgTile[] => {
    const profile = this.instagramUrl();
    const feed = this.igFeed();
    if (feed.length) {
      const tiles = feed.slice(0, 7).map((t) => ({
        image: t.image,
        permalink: t.permalink || profile
      }));
      while (tiles.length < 7) tiles.push({ image: '', permalink: profile });
      return tiles;
    }

    const layout = this.home.layout();
    const urls = [
      ...layout.categories.map((c) => c.image),
      ...layout.collections.map((c) => c.image),
      layout.story_left_image,
      layout.story_right_image,
      ...layout.hero_slides.map((s) => s.image)
    ]
      .map((u) => String(u || '').trim())
      .filter(Boolean);
    const unique = [...new Set(urls)].slice(0, 7);
    while (unique.length < 7) unique.push('');
    return unique.slice(0, 7).map((image) => ({ image, permalink: profile }));
  });

  ngOnInit(): void {
    this.pagesService.ensureLoaded().subscribe();
    if (!this.home.loaded()) {
      this.home.load().subscribe();
    }
    this.http.get<{ items?: Array<{ image?: string; permalink?: string }> }>('/api/instagram/feed').subscribe({
      next: (res) => {
        const items = (res?.items || [])
          .map((i) => ({
            image: String(i.image || '').trim(),
            permalink: String(i.permalink || '').trim()
          }))
          .filter((i) => !!i.image);
        if (items.length) this.igFeed.set(items);
      },
      error: () => {
        /* keep Accueil fallback */
      }
    });
  }

  isOn(slug: string): boolean {
    return this.pagesService.isEnabled(slug);
  }

  /** Extra shop/info links that are not already listed in CMS footer pages. */
  showExtra(slug: string): boolean {
    if (!this.isOn(slug)) return false;
    return !this.pagesService.footerPages().some((p) => p.slug === slug);
  }

  pageLabel(slug: string, fallback: string): string {
    return this.ts.pageKey(slug) || fallback;
  }

  subscribe(): void {
    const value = this.email.trim().toLowerCase();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    if (!ok) {
      this.status = 'invalid';
      return;
    }
    this.status = 'loading';
    this.http.post('/api/newsletter', { email: value }).subscribe({
      next: () => {
        this.status = 'success';
        this.email = '';
      },
      error: () => {
        this.status = 'error';
      }
    });
  }
}
