import { Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe, DatePipe } from '@angular/common';
import { ApiService } from '../../services/api.service';

const EMPTY_PERIOD = {
  visits: 0,
  unique_visitors: 0,
  returning_visitors: 0,
  avg_visits_per_visitor: 0,
  engagement_rate: 0
};

const EMPTY = {
  last24h: { ...EMPTY_PERIOD },
  lastMonth: { ...EMPTY_PERIOD },
  lastYear: { ...EMPTY_PERIOD },
  total: { ...EMPTY_PERIOD },
  topPages: [] as { path: string; visits: number; unique_visitors: number }[],
  topIps: [] as { ip: string; visits: number; last_seen: string }[],
  last7Days: Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    return { date: d.toISOString().slice(0, 10), visits: 0, unique_visitors: 0 };
  })
};

@Component({
  selector: 'app-admin-stats',
  standalone: true,
  imports: [DecimalPipe, DatePipe],
  templateUrl: './admin-stats.component.html',
  styleUrl: './admin-stats.component.css'
})
export class AdminStatsComponent implements OnInit {
  private api = inject(ApiService);
  stats = signal(EMPTY);
  loaded = signal(false);

  ngOnInit(): void {
    this.api.adminGetVisitStats().subscribe({
      next: (s) => {
        this.stats.set({
          ...EMPTY,
          ...s,
          last24h: { ...EMPTY_PERIOD, ...s?.last24h },
          lastMonth: { ...EMPTY_PERIOD, ...s?.lastMonth },
          lastYear: { ...EMPTY_PERIOD, ...s?.lastYear },
          total: { ...EMPTY_PERIOD, ...s?.total },
          topPages: s?.topPages || [],
          topIps: s?.topIps || [],
          last7Days: s?.last7Days?.length ? s.last7Days : EMPTY.last7Days
        });
        this.loaded.set(true);
      },
      error: () => {
        this.stats.set(EMPTY);
        this.loaded.set(true);
      }
    });
  }

  getMaxVisits(): number {
    return Math.max(1, ...this.stats().last7Days.map((d) => Number(d.visits) || 0));
  }

  getBarHeight(visits: number): number {
    return ((Number(visits) || 0) / this.getMaxVisits()) * 100;
  }

  getMaxPageVisits(): number {
    const pages = this.stats().topPages;
    if (!pages.length) return 1;
    return Math.max(1, ...pages.map((p) => Number(p.visits) || 0));
  }

  getMaxIpVisits(): number {
    const ips = this.stats().topIps;
    if (!ips.length) return 1;
    return Math.max(1, ...ips.map((p) => Number(p.visits) || 0));
  }
}
