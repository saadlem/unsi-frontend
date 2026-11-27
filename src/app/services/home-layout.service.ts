import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

export interface HomeSlide {
  image: string;
  title: string;
  subtitle: string;
  cta_label: string;
  cta_link: string;
}

export interface HomeLinkCard {
  image: string;
  title: string;
  link: string;
}

export interface HomeLayout {
  hero_slides: HomeSlide[];
  categories: HomeLinkCard[];
  collections: HomeLinkCard[];
  story_left_image: string;
  story_right_image: string;
  story_title: string;
  story_body: string;
}

export const DEFAULT_HOME_LAYOUT: HomeLayout = {
  hero_slides: [
    {
      image: '',
      title: "L'art de recevoir commence ici",
      subtitle: 'Des pièces uniques pour une table élégante et une maison qui vous ressemble.',
      cta_label: 'Découvrir la collection',
      cta_link: '/products'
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
    'Chez UNSI, nous croyons que le quotidien mérite d’être célébré. Des objets choisis avec amour pour une maison plus chaleureuse, plus personnelle.'
};

@Injectable({ providedIn: 'root' })
export class HomeLayoutService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private apiUrl = environment.apiUrl;

  readonly layout = signal<HomeLayout>(DEFAULT_HOME_LAYOUT);
  readonly loaded = signal(false);

  load(): Observable<HomeLayout> {
    return this.http.get<HomeLayout>(`${this.apiUrl}/home-layout`).pipe(
      tap((data) => {
        this.layout.set(this.normalize(data));
        this.loaded.set(true);
      }),
      catchError(() => {
        this.layout.set(DEFAULT_HOME_LAYOUT);
        this.loaded.set(true);
        return of(DEFAULT_HOME_LAYOUT);
      })
    );
  }

  adminSave(layout: HomeLayout): Observable<HomeLayout> {
    const token = this.auth.getToken();
    return this.http
      .put<HomeLayout>(`${this.apiUrl}/admin/home-layout`, layout, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .pipe(tap((data) => this.layout.set(this.normalize(data))));
  }

  private normalize(data: Partial<HomeLayout> | null | undefined): HomeLayout {
    return {
      hero_slides:
        Array.isArray(data?.hero_slides) && data!.hero_slides!.length
          ? data!.hero_slides!
          : DEFAULT_HOME_LAYOUT.hero_slides,
      categories:
        Array.isArray(data?.categories) && data!.categories!.length
          ? data!.categories!
          : DEFAULT_HOME_LAYOUT.categories,
      collections:
        Array.isArray(data?.collections) && data!.collections!.length
          ? data!.collections!
          : DEFAULT_HOME_LAYOUT.collections,
      story_left_image: data?.story_left_image || '',
      story_right_image: data?.story_right_image || '',
      story_title: data?.story_title || DEFAULT_HOME_LAYOUT.story_title,
      story_body: data?.story_body || DEFAULT_HOME_LAYOUT.story_body
    };
  }
}
