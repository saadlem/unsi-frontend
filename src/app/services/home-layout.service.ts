import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

export interface SlideColors {
  title_color: string;
  text_color: string;
  cta_bg: string;
  cta_text: string;
}

export interface SectionColors {
  title_color: string;
  text_color: string;
  link_color: string;
  accent: string;
  card_title: string;
  card_link: string;
}

export type SlideAlign = 'left' | 'center' | 'right';

export interface HomeSlide extends SlideColors {
  image: string;
  title: string;
  subtitle: string;
  cta_label: string;
  cta_link: string;
  align?: SlideAlign;
}

export interface HomeLinkCard {
  image: string;
  title: string;
  link: string;
}

export interface HomeColors {
  hero_title: string;
  hero_text: string;
  hero_cta_bg: string;
  hero_cta_text: string;
  section_title: string;
  section_text: string;
  card_title: string;
  card_link: string;
  story_title: string;
  story_text: string;
  accent: string;
  footer_bg: string;
}

export type HomeSectionType = 'hero' | 'featured' | 'categories' | 'collections' | 'features' | 'story' | 'custom';

export interface HomeSection extends SectionColors {
  id: string;
  type: HomeSectionType;
  label: string;
  enabled: boolean;
  comingSoon: boolean;
  title?: string;
  body?: string;
  image?: string;
  link?: string;
  /** Products picked for the "Coup de cœur" section. */
  product_ids?: number[];
}

export interface InstagramSettings {
  enabled: boolean;
  handle: string;
  title: string;
  subtitle: string;
  embed_html: string;
}

export interface HomeLayout {
  hero_slides: HomeSlide[];
  categories: HomeLinkCard[];
  collections: HomeLinkCard[];
  story_left_image: string;
  story_right_image: string;
  story_title: string;
  story_body: string;
  footer_tagline: string;
  colors: HomeColors;
  sections: HomeSection[];
  instagram: InstagramSettings;
}

export const DEFAULT_SLIDE_COLORS: SlideColors = {
  title_color: '#FFFFFF',
  text_color: '#FFFFFF',
  cta_bg: '#FFF7FB',
  cta_text: '#B83258'
};

export const DEFAULT_SECTION_COLORS: SectionColors = {
  title_color: '#4A2A35',
  text_color: '#7A4A58',
  link_color: '#B83258',
  accent: '#B83258',
  card_title: '#4A2A35',
  card_link: '#B83258'
};

export const DEFAULT_HOME_COLORS: HomeColors = {
  hero_title: '#FFFFFF',
  hero_text: '#FFFFFF',
  hero_cta_bg: '#FFF7FB',
  hero_cta_text: '#B83258',
  section_title: '#4A2A35',
  section_text: '#7A4A58',
  card_title: '#4A2A35',
  card_link: '#B83258',
  story_title: '#B83258',
  story_text: '#7A4A58',
  accent: '#B83258',
  footer_bg: '#89060C'
};

export const DEFAULT_INSTAGRAM: InstagramSettings = {
  enabled: true,
  handle: 'unsi.home',
  title: 'Suivez-nous sur Instagram',
  subtitle: '@unsi.home',
  embed_html: ''
};

export const DEFAULT_HOME_SECTIONS: HomeSection[] = [
  { id: 'hero', type: 'hero', label: 'Hero', enabled: true, comingSoon: false, ...DEFAULT_SECTION_COLORS },
  { id: 'featured', type: 'featured', label: 'Coup de cœur', enabled: true, comingSoon: false, product_ids: [], ...DEFAULT_SECTION_COLORS },
  { id: 'categories', type: 'categories', label: 'Catégories', enabled: true, comingSoon: false, ...DEFAULT_SECTION_COLORS },
  { id: 'collections', type: 'collections', label: 'Collections', enabled: true, comingSoon: false, ...DEFAULT_SECTION_COLORS },
  { id: 'features', type: 'features', label: 'Avantages', enabled: true, comingSoon: false, ...DEFAULT_SECTION_COLORS },
  {
    id: 'story',
    type: 'story',
    label: 'Univers',
    enabled: true,
    comingSoon: false,
    ...DEFAULT_SECTION_COLORS,
    title_color: '#B83258'
  }
];

export const DEFAULT_HOME_LAYOUT: HomeLayout = {
  hero_slides: [
    {
      image: '',
      title: "L'art de recevoir commence ici",
      subtitle: 'Des pièces pour une table élégante et une maison qui vous ressemble.',
      cta_label: 'Découvrir la collection',
      cta_link: '/products',
      align: 'right',
      ...DEFAULT_SLIDE_COLORS
    }
  ],
  categories: [
    { image: '', title: 'Art de la table', link: '/products' },
    { image: '', title: 'Décoration', link: '/products' },
    { image: '', title: 'Tasses & Café', link: '/products' },
    { image: '', title: 'Verres', link: '/products' },
    { image: '', title: 'Vases & Accessoires', link: '/products' }
  ],
  collections: [
    { image: '', title: 'Collection Grenat & Rose', link: '/products' },
    { image: '', title: 'Collection Bleu', link: '/products' },
    { image: '', title: 'Collection Vert', link: '/products' },
    { image: '', title: 'Collection Beige & Marron', link: '/products' },
    { image: '', title: 'Coffee Moment', link: '/products' }
  ],
  story_left_image: '',
  story_right_image: '',
  story_title: 'Un univers à votre image',
  story_body:
    'Chez UNSI, nous croyons que le quotidien mérite d’être célébré. Des objets choisis avec amour pour une maison plus chaleureuse, plus personnelle.',
  footer_tagline: 'Objets pour un quotidien plus chaleureux. Des détails pensés, une vie plus joyeuse. Bientôt au Maroc.',
  colors: { ...DEFAULT_HOME_COLORS },
  sections: DEFAULT_HOME_SECTIONS.map((s) => ({ ...s })),
  instagram: { ...DEFAULT_INSTAGRAM }
};

@Injectable({ providedIn: 'root' })
export class HomeLayoutService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private apiUrl = environment.apiUrl;

  readonly layout = signal<HomeLayout>(structuredClone(DEFAULT_HOME_LAYOUT));
  readonly loaded = signal(false);

  load(): Observable<HomeLayout> {
    return this.http.get<HomeLayout>(`${this.apiUrl}/home-layout`).pipe(
      map((data) => this.normalize(data)),
      tap((layout) => {
        this.layout.set(layout);
        this.loaded.set(true);
      }),
      catchError(() => {
        const fallback = structuredClone(DEFAULT_HOME_LAYOUT);
        this.layout.set(fallback);
        this.loaded.set(true);
        return of(fallback);
      })
    );
  }

  adminSave(layout: HomeLayout): Observable<HomeLayout> {
    const token = this.auth.getToken();
    return this.http
      .put<HomeLayout>(`${this.apiUrl}/admin/home-layout`, layout, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .pipe(
        map((data) => this.normalize(data)),
        tap((layout) => this.layout.set(layout))
      );
  }

  private normalize(data: Partial<HomeLayout> | null | undefined): HomeLayout {
    const rawSections = Array.isArray(data?.sections) ? data!.sections! : [];
    const byType = new Map<string, any>();
    for (const s of rawSections) {
      const type = String((s as any)?.type || '');
      if (type && !byType.has(type)) byType.set(type, s);
    }
    // Start from known site sections (keeps admin in sync with the real site), preserve saved state/order.
    const known: HomeSection[] = DEFAULT_HOME_SECTIONS.map((def) => {
      const saved = byType.get(def.type) || rawSections.find((x: any) => String(x?.id || '') === def.id);
      const s: any = saved || {};
      return {
        ...def,
        id: String(s?.id || def.id),
        type: def.type,
        label: String(s?.label || def.label),
        enabled: s?.enabled !== false,
        comingSoon: !!s?.comingSoon,
        title: String(s?.title || def.title || ''),
        body: String(s?.body || def.body || ''),
        image: String(s?.image || def.image || ''),
        link: String(s?.link || def.link || ''),
        product_ids: Array.isArray(s?.product_ids)
          ? s.product_ids
              .map((v: any) => parseInt(v, 10))
              .filter((v: number) => Number.isFinite(v) && v > 0)
              .slice(0, 24)
          : [],
        title_color: s?.title_color || def.title_color || DEFAULT_SECTION_COLORS.title_color,
        text_color: s?.text_color || def.text_color || DEFAULT_SECTION_COLORS.text_color,
        link_color: s?.link_color || def.link_color || DEFAULT_SECTION_COLORS.link_color,
        accent: s?.accent || def.accent || DEFAULT_SECTION_COLORS.accent,
        card_title: s?.card_title || def.card_title || DEFAULT_SECTION_COLORS.card_title,
        card_link: s?.card_link || def.card_link || DEFAULT_SECTION_COLORS.card_link
      } as HomeSection;
    });
    // Preserve saved ordering for known sections when available.
    const orderedKnown = [...known].sort((a, b) => {
      const ia = rawSections.findIndex((x: any) => String(x?.type || x?.id) === a.type || String(x?.id) === a.id);
      const ib = rawSections.findIndex((x: any) => String(x?.type || x?.id) === b.type || String(x?.id) === b.id);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
    const custom = rawSections
      .filter((s: any) => String(s?.type || 'custom') === 'custom')
      .map((s: any, i: number) => ({
        id: String(s?.id || `custom_${i + 1}`),
        type: 'custom' as HomeSectionType,
        label: String(s?.label || 'Section personnalisée'),
        enabled: s?.enabled !== false,
        comingSoon: !!s?.comingSoon,
        title: String(s?.title || ''),
        body: String(s?.body || ''),
        image: String(s?.image || ''),
        link: String(s?.link || ''),
        ...DEFAULT_SECTION_COLORS,
        title_color: s?.title_color || DEFAULT_SECTION_COLORS.title_color,
        text_color: s?.text_color || DEFAULT_SECTION_COLORS.text_color,
        link_color: s?.link_color || DEFAULT_SECTION_COLORS.link_color,
        accent: s?.accent || DEFAULT_SECTION_COLORS.accent,
        card_title: s?.card_title || DEFAULT_SECTION_COLORS.card_title,
        card_link: s?.card_link || DEFAULT_SECTION_COLORS.card_link
      }));
    const sections = rawSections.length ? [...orderedKnown, ...custom] : DEFAULT_HOME_SECTIONS.map((s) => ({ ...s }));

    const hero_slides =
      Array.isArray(data?.hero_slides) && data!.hero_slides!.length
        ? data!.hero_slides!.map((s) => ({
            image: String(s?.image || ''),
            title: String(s?.title || ''),
            subtitle: String(s?.subtitle || ''),
            cta_label: String(s?.cta_label || ''),
            cta_link: String(s?.cta_link || '/products'),
            align: (s?.align === 'left' || s?.align === 'center' ? s.align : 'right') as SlideAlign,
            ...DEFAULT_SLIDE_COLORS,
            title_color: s?.title_color || DEFAULT_SLIDE_COLORS.title_color,
            text_color: s?.text_color || DEFAULT_SLIDE_COLORS.text_color,
            cta_bg: s?.cta_bg || DEFAULT_SLIDE_COLORS.cta_bg,
            cta_text: s?.cta_text || DEFAULT_SLIDE_COLORS.cta_text
          }))
        : DEFAULT_HOME_LAYOUT.hero_slides.map((s) => ({ ...s }));

    return {
      hero_slides,
      categories: Array.isArray(data?.categories)
        ? data!.categories!.map((c) => ({
            image: String(c?.image || ''),
            title: String(c?.title || ''),
            link: String(c?.link || '/products')
          }))
        : DEFAULT_HOME_LAYOUT.categories.map((c) => ({ ...c })),
      collections: Array.isArray(data?.collections)
        ? data!.collections!.map((c) => ({
            image: String(c?.image || ''),
            title: String(c?.title || ''),
            link: String(c?.link || '/products')
          }))
        : DEFAULT_HOME_LAYOUT.collections.map((c) => ({ ...c })),
      story_left_image: data?.story_left_image || '',
      story_right_image: data?.story_right_image || '',
      story_title: data?.story_title || DEFAULT_HOME_LAYOUT.story_title,
      story_body: data?.story_body || DEFAULT_HOME_LAYOUT.story_body,
      footer_tagline: data?.footer_tagline || DEFAULT_HOME_LAYOUT.footer_tagline,
      colors: { ...DEFAULT_HOME_COLORS, ...(data?.colors || {}) },
      sections,
      instagram: {
        ...DEFAULT_INSTAGRAM,
        ...(data?.instagram || {}),
        handle: String(data?.instagram?.handle || DEFAULT_INSTAGRAM.handle)
          .replace(/^@+/, '')
          .trim() || DEFAULT_INSTAGRAM.handle,
        enabled: data?.instagram?.enabled !== false
      }
    };
  }
}
