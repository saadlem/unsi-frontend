import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { SeoService } from '../../services/seo.service';
import { PageThemeDirective } from '../../directives/page-theme.directive';

@Component({
  selector: 'app-tracking',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe, PageThemeDirective],
  templateUrl: './tracking.component.html',
  styleUrls: ['./tracking.component.css']
})
export class TrackingComponent implements OnInit {
  private http = inject(HttpClient);
  private seo = inject(SeoService);
  private route = inject(ActivatedRoute);

  ngOnInit(): void {
    this.seo.updateTags({
      title: 'Suivi de Commande',
      description: 'Suivez votre commande en temps réel.',
      url: '/suivi'
    });

    const order = this.route.snapshot.queryParamMap.get('order');
    if (order) {
      this.orderNumber = order;
      this.trackOrder();
    }
  }

  orderNumber = '';
  loading = false;
  error = '';
  order: any = null;

  statuses = [
    { key: 'pending' },
    { key: 'confirmed' },
    { key: 'shipped' },
    { key: 'delivered' }
  ];

  trackOrder() {
    const num = this.orderNumber.trim();
    if (!num) return;

    this.loading = true;
    this.error = '';
    this.order = null;

    this.http.get<any>(`/api/orders/track/${num}`).subscribe({
      next: (res) => {
        this.order = res;
        this.loading = false;
      },
      error: () => {
        this.error = 'tracking.notFound';
        this.loading = false;
      }
    });
  }

  isCancelled(): boolean {
    return this.order?.status === 'cancelled';
  }

  getStatusIndex(): number {
    if (!this.order) return -1;
    const order = ['pending', 'confirmed', 'shipped', 'delivered'];
    const index = order.indexOf(this.order.status);
    return index === -1 ? 0 : index;
  }
}
