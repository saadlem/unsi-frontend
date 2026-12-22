import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../services/seo.service';
import { TranslateService } from '../../services/translate.service';
import { RevealDirective } from '../../directives/reveal.directive';
import { ImgSkeletonDirective } from '../../directives/img-skeleton.directive';

interface HistoireSection {
  title: string;
  body: string;
}

interface HistoireContent {
  title: string;
  lead: string;
  sections: HistoireSection[];
  closing: string;
  image: string;
  cta_label: string;
  cta_link: string;
}

@Component({
  selector: 'app-notre-histoire',
  standalone: true,
  imports: [RouterLink, RevealDirective, ImgSkeletonDirective],
  templateUrl: './notre-histoire.component.html',
  styleUrls: ['./notre-histoire.component.css']
})
export class NotreHistoireComponent implements OnInit {
  private seo = inject(SeoService);
  private http = inject(HttpClient);
  private ts = inject(TranslateService);

  content = signal<HistoireContent | null>(null);
  loaded = signal(false);

  isExternalLink(link: string | null | undefined): boolean {
    return !!link && /^https?:\/\//i.test(link);
  }

  ngOnInit(): void {
    this.seo.updateTags({
      title: 'Notre Histoire',
      description:
        'L’âme d’UNSI — célébrer les petits moments du quotidien avec des objets pensés, chaleureux et joyeux.',
      url: '/notre-histoire'
    });

    this.http.get<HistoireContent>('/api/histoire').subscribe({
      next: (data) => {
        const content = this.normalize(data);
        this.content.set(content);
        this.loaded.set(true);
        this.seo.updateTags({
          title: content.title || 'Notre Histoire',
          description: content.lead || content.closing || '',
          image: content.image || undefined,
          url: '/notre-histoire'
        });
      },
      error: () => {
        this.content.set(this.fallbackFromI18n());
        this.loaded.set(true);
      }
    });
  }

  private normalize(data: Partial<HistoireContent> | null): HistoireContent {
    const fallback = this.fallbackFromI18n();
    const sections =
      Array.isArray(data?.sections) && data!.sections!.length
        ? data!.sections!.map((s) => ({
            title: s?.title || '',
            body: s?.body || ''
          }))
        : fallback.sections;
    return {
      title: data?.title || fallback.title,
      lead: data?.lead || fallback.lead,
      sections,
      closing: data?.closing || fallback.closing,
      image: data?.image || '',
      cta_label: data?.cta_label || fallback.cta_label,
      cta_link: data?.cta_link || fallback.cta_link
    };
  }

  private fallbackFromI18n(): HistoireContent {
    return {
      title: this.ts.t('histoire.title'),
      lead: this.ts.t('histoire.lead'),
      sections: [
        { title: this.ts.t('histoire.s1Title'), body: this.ts.t('histoire.s1') },
        { title: this.ts.t('histoire.s2Title'), body: this.ts.t('histoire.s2') },
        { title: this.ts.t('histoire.s3Title'), body: this.ts.t('histoire.s3') },
        { title: this.ts.t('histoire.s4Title'), body: this.ts.t('histoire.s4') }
      ],
      closing: this.ts.t('histoire.closing'),
      image: '',
      cta_label: this.ts.t('histoire.cta'),
      cta_link: '/products'
    };
  }
}
