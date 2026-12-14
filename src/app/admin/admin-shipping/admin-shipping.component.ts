import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { AdminToastService } from '../../services/admin-toast.service';

interface ShippingRate {
  id?: number;
  city: string;
  cityAr: string;
  price: number;
  delay: string;
}

@Component({
  selector: 'app-admin-shipping',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-shipping.component.html',
  styleUrl: './admin-shipping.component.css'
})
export class AdminShippingComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(AdminToastService);

  rates: ShippingRate[] = [];
  loading = true;
  saving = false;
  query = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.api.adminGetShippingRates().subscribe({
      next: (rows: any[]) => {
        this.rates = (rows || []).map((r: any) => ({
          id: r.id,
          city: r.city || '',
          cityAr: r.cityAr || r.city_ar || '',
          price: Number(r.price) || 35,
          delay: r.delay || r.delay_label || '24h – 96h'
        }));
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.toast.error('Impossible de charger la grille de livraison');
      }
    });
  }

  get filtered(): ShippingRate[] {
    const q = this.norm(this.query);
    if (!q) return this.rates;
    return this.rates.filter(r => this.norm(r.city + ' ' + (r.cityAr || '')).includes(q));
  }

  private norm(v: string): string {
    return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  addRate(): void {
    this.rates = [{ city: '', cityAr: '', price: 35, delay: '24h – 96h' }, ...this.rates];
  }

  removeRate(i: number): void {
    const row = this.filtered[i];
    const idx = this.rates.indexOf(row);
    if (idx >= 0) this.rates.splice(idx, 1);
  }

  save(): void {
    const cleaned = this.rates
      .map(r => ({
        city: String(r.city || '').trim(),
        cityAr: String(r.cityAr || '').trim(),
        price: (Number(r.price) === 39 || Number(r.price) === 45) ? Number(r.price) : 35,
        delay: String(r.delay || '24h – 96h').trim() || '24h – 96h'
      }))
      .filter(r => r.city);
    this.saving = true;
    this.api.adminSaveShippingRates(cleaned).subscribe({
      next: () => {
        this.saving = false;
        this.toast.success('Grille de livraison enregistrée');
        this.load();
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.error || 'Enregistrement impossible');
      }
    });
  }
}
