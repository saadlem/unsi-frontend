import { Injectable, signal } from '@angular/core';

export type AdminToastKind = 'success' | 'error' | 'info';

export interface AdminToast {
  id: number;
  kind: AdminToastKind;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class AdminToastService {
  private seq = 0;
  readonly toasts = signal<AdminToast[]>([]);

  success(message: string, durationMs = 3200): void {
    this.push('success', message, durationMs);
  }

  error(message: string, durationMs = 4500): void {
    this.push('error', message, durationMs);
  }

  info(message: string, durationMs = 3200): void {
    this.push('info', message, durationMs);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private push(kind: AdminToastKind, message: string, durationMs: number): void {
    const id = ++this.seq;
    this.toasts.update((list) => [...list, { id, kind, message }]);
    window.setTimeout(() => this.dismiss(id), durationMs);
  }
}
