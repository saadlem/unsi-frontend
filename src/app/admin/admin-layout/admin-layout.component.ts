import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { RouterLink, RouterOutlet, RouterLinkActive, Router, NavigationEnd } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { AdminToastComponent } from '../admin-toast/admin-toast.component';

export type AdminView = 'ops' | 'site';

const SITE_PREFIXES = [
  '/admin/home',
  '/admin/pages',
  '/admin/histoire',
  '/admin/banner',
  '/admin/blog',
  '/admin/site-status',
  '/admin/skins'
];

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AdminToastComponent],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.css'
})
export class AdminLayoutComponent implements OnInit, OnDestroy {
  auth = inject(AuthService);
  private notifService = inject(NotificationService);
  private router = inject(Router);
  private sub?: Subscription;

  sidebarOpen = false;
  sidebarCollapsed = false;
  notifPanelOpen = false;
  view: AdminView = 'ops';

  get notifications() { return this.notifService.notifications(); }
  get unreadCount() { return this.notifService.unreadCount(); }

  ngOnInit(): void {
    const token = this.auth.getToken();
    if (!token) {
      this.router.navigate(['/account']);
      return;
    }
    if (!this.auth.isLoggedIn()) {
      this.auth.syncFromStorage();
    }
    this.auth.checkAuth().subscribe();
    this.notifService.connect();

    this.syncViewFromUrl(this.router.url);
    this.sub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => this.syncViewFromUrl(e.urlAfterRedirects));
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.notifService.disconnect();
  }

  setView(view: AdminView): void {
    this.view = view;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('admin-sidebar-view', view);
    }
    const target = view === 'site' ? '/admin/home' : '/admin/dashboard';
    if (!this.router.url.startsWith(target)) {
      this.router.navigateByUrl(target);
    }
    this.sidebarOpen = false;
  }

  private syncViewFromUrl(url: string): void {
    const path = (url.split('?')[0] || '').replace(/\/$/, '') || '/';
    if (SITE_PREFIXES.some((p) => path === p || path.startsWith(p + '/'))) {
      this.view = 'site';
      return;
    }
    if (path.startsWith('/admin')) {
      this.view = 'ops';
    }
  }

  toggleNotifPanel(): void {
    this.notifPanelOpen = !this.notifPanelOpen;
    if (this.notifPanelOpen) {
      this.notifService.markAllRead();
    }
  }

  formatTime(date: Date): string {
    const d = new Date(date);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  logout(): void {
    this.notifService.disconnect();
    this.auth.logout();
  }
}
