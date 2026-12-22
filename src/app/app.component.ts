import { Component, HostBinding, effect, inject, OnInit } from '@angular/core';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { CommonModule, ViewportScroller } from '@angular/common';
import { HeaderComponent } from './components/header/header.component';
import { FooterComponent } from './components/footer/footer.component';
import { PromoBannerComponent } from './components/promo-banner/promo-banner.component';
import { filter, map } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { ApiService } from './services/api.service';
import { BackgroundMusicService } from './services/background-music.service';
import { SkinService } from './services/skin.service';
import { SkinAtmosphereComponent } from './components/skin-atmosphere/skin-atmosphere.component';
import { HomeLayoutService } from './services/home-layout.service';
import { ChristmasDecorComponent } from './components/christmas-decor/christmas-decor.component';
import { CookieBannerComponent } from './components/cookie-banner/cookie-banner.component';
import { CookieConsentService } from './services/cookie-consent.service';

declare global {
  interface Window {
    adsbygoogle: Record<string, unknown>[];
  }
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, FooterComponent, PromoBannerComponent, CommonModule, SkinAtmosphereComponent, ChristmasDecorComponent, CookieBannerComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  title = 'unsi-shop';
  private router = inject(Router);
  private viewport = inject(ViewportScroller);
  private api = inject(ApiService);
  readonly music = inject(BackgroundMusicService);
  readonly skins = inject(SkinService);
  private home = inject(HomeLayoutService);
  private consent = inject(CookieConsentService);

  /** Footer color, exposed globally so buttons/titles can follow it. */
  @HostBinding('style.--footer-bg')
  get footerBg(): string {
    return this.home.layout().colors.footer_bg || '#89060C';
  }

  @HostBinding('style.--blue-dark')
  get accentDark(): string {
    return this.footerBg;
  }

  @HostBinding('style.--blue')
  get accent(): string {
    return this.footerBg;
  }

  hideLayout = toSignal(
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd),
      map(() => this.router.url.startsWith('/admin') || this.router.url === '/account' || this.router.url.startsWith('/account'))
    ),
    { initialValue: this.router.url.startsWith('/admin') || this.router.url.startsWith('/account') }
  );

  constructor() {
    effect(() => {
      const hidden = this.hideLayout();
      this.music.setStorefrontActive(!hidden);
      if (hidden) return;
      // Angular strips <script> in templates; push after the <ins> is in the DOM.
      setTimeout(() => {
        try {
          (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch {
          // AdSense may throw if the slot is already filled.
        }
      });
    });
  }

  ngOnInit(): void {
    this.music.init();
    this.skins.init();

    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        const tree = this.router.parseUrl(e.urlAfterRedirects);
        const fragment = tree.fragment;
        if (fragment) {
          // Wait a tick for the destination view to render
          setTimeout(() => this.viewport.scrollToAnchor(fragment), 50);
        } else {
          this.viewport.scrollToPosition([0, 0]);
        }

        const path = e.urlAfterRedirects.split('?')[0].split('#')[0] || '/';
        if (!path.startsWith('/admin') && this.consent.accepted()) {
          this.api.trackVisit(path).subscribe({ error: () => {} });
        }
      });
  }

  toggleMusic(): void {
    this.music.toggleMute();
  }
}
