import { Component, OnInit, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { WishlistService } from '../../services/wishlist.service';
import { TranslateService } from '../../services/translate.service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { PagesService } from '../../services/pages.service';
import { HomeLayoutService } from '../../services/home-layout.service';
import { ImgSkeletonDirective } from '../../directives/img-skeleton.directive';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, TranslatePipe, ImgSkeletonDirective],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent implements OnInit {
  cartService = inject(CartService);
  wishlistService = inject(WishlistService);
  ts = inject(TranslateService);
  pagesService = inject(PagesService);
  home = inject(HomeLayoutService);
  mobileMenuOpen = false;

  ngOnInit(): void {
    this.pagesService.ensureLoaded().subscribe();
    if (!this.home.loaded()) {
      this.home.load().subscribe();
    }
  }

  toggleMenu(): void {
    this.mobileMenuOpen = !this.mobileMenuOpen;
    if (typeof document !== 'undefined') {
      document.body.style.overflow = this.mobileMenuOpen ? 'hidden' : '';
    }
  }

  closeMenu(): void {
    this.mobileMenuOpen = false;
    if (typeof document !== 'undefined') {
      document.body.style.overflow = '';
    }
  }

  isOn(slug: string): boolean {
    return this.pagesService.isEnabled(slug);
  }

  /** Prefer i18n key for API page labels (API stores French only). */
  pageLabel(slug: string, fallback: string): string {
    return this.ts.pageKey(slug) || fallback;
  }
}
