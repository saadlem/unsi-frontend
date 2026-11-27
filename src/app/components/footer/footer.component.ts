import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { PagesService } from '../../services/pages.service';
import { TranslateService } from '../../services/translate.service';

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

  email = '';
  status: 'idle' | 'loading' | 'success' | 'error' | 'invalid' = 'idle';

  ngOnInit(): void {
    this.pagesService.ensureLoaded().subscribe();
  }

  isOn(slug: string): boolean {
    return this.pagesService.isEnabled(slug);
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
