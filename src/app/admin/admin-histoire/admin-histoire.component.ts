import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ApiService } from '../../services/api.service';
import { AdminToastService } from '../../services/admin-toast.service';

export interface HistoireSection {
  title: string;
  body: string;
}

export interface HistoireContent {
  title: string;
  lead: string;
  sections: HistoireSection[];
  closing: string;
  image: string;
  cta_label: string;
  cta_link: string;
}

@Component({
  selector: 'app-admin-histoire',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './admin-histoire.component.html',
  styleUrl: './admin-histoire.component.css'
})
export class AdminHistoireComponent implements OnInit {
  private http = inject(HttpClient);
  private api = inject(ApiService);
  private toast = inject(AdminToastService);

  form: HistoireContent = {
    title: 'Notre Histoire',
    lead: '',
    sections: [{ title: '', body: '' }],
    closing: '',
    image: '',
    cta_label: 'Découvrir nos produits',
    cta_link: '/products'
  };

  loading = true;
  saving = false;
  saved = false;
  error = '';
  uploading = false;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.http.get<HistoireContent>('/api/histoire').subscribe({
      next: (data) => {
        this.form = {
          title: data?.title || 'Notre Histoire',
          lead: data?.lead || '',
          sections:
            Array.isArray(data?.sections) && data.sections.length
              ? data.sections.map((s) => ({ title: s.title || '', body: s.body || '' }))
              : [{ title: '', body: '' }],
          closing: data?.closing || '',
          image: data?.image || '',
          cta_label: data?.cta_label || 'Découvrir nos produits',
          cta_link: data?.cta_link || '/products'
        };
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.error = 'Impossible de charger le contenu.';
      }
    });
  }

  addSection(): void {
    this.form.sections = [...this.form.sections, { title: '', body: '' }];
  }

  removeSection(index: number): void {
    if (this.form.sections.length <= 1) return;
    this.form.sections = this.form.sections.filter((_, i) => i !== index);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length || this.uploading) return;
    this.uploading = true;
    this.toast.info('Upload en cours…');
    this.api.uploadImage(input.files[0]).subscribe({
      next: (res) => {
        this.form.image = res.url;
        this.uploading = false;
        input.value = '';
        this.toast.success('Image uploadée');
      },
      error: () => {
        this.uploading = false;
        input.value = '';
        this.toast.error('Erreur lors de l’upload');
      }
    });
  }

  save(): void {
    this.saving = true;
    this.saved = false;
    this.error = '';
    this.http.put<HistoireContent>('/api/admin/histoire', this.form).subscribe({
      next: (data) => {
        this.form = {
          ...this.form,
          ...data,
          sections:
            Array.isArray(data?.sections) && data.sections.length
              ? data.sections
              : this.form.sections
        };
        this.saving = false;
        this.saved = true;
        setTimeout(() => (this.saved = false), 3000);
      },
      error: (err) => {
        this.saving = false;
        this.error =
          err?.status === 401
            ? 'Session expirée. Reconnectez-vous, puis réessayez.'
            : 'Enregistrement impossible.';
      }
    });
  }
}
