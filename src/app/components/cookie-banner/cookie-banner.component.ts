import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CookieConsentService } from '../../services/cookie-consent.service';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-cookie-banner',
  standalone: true,
  templateUrl: './cookie-banner.component.html',
  styleUrl: './cookie-banner.component.css'
})
export class CookieBannerComponent {
  readonly consent = inject(CookieConsentService);
  private router = inject(Router);
  private api = inject(ApiService);

  accept(): void {
    this.consent.accept();
    const path = this.router.url.split('?')[0].split('#')[0] || '/';
    if (!path.startsWith('/admin')) {
      this.api.trackVisit(path).subscribe({ error: () => {} });
    }
  }

  decline(): void {
    this.consent.decline();
  }
}
