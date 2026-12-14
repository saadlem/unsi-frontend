import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { AdminToastService } from '../../services/admin-toast.service';

@Component({
  selector: 'app-admin-credentials',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-credentials.component.html',
  styleUrl: './admin-credentials.component.css'
})
export class AdminCredentialsComponent implements OnInit {
  auth = inject(AuthService);
  private toast = inject(AdminToastService);

  name = '';
  username = '';
  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  saving = false;

  ngOnInit(): void {
    const admin = this.auth.admin();
    this.name = admin?.name || '';
    this.username = admin?.username || '';
  }

  save(): void {
    if (!this.currentPassword.trim()) {
      this.toast.error('Le mot de passe actuel est requis');
      return;
    }
    if (!this.username.trim()) {
      this.toast.error("Le nom d'utilisateur est requis");
      return;
    }
    if (this.newPassword && this.newPassword.length < 8) {
      this.toast.error('Le nouveau mot de passe doit contenir au moins 8 caractères');
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.toast.error('La confirmation du mot de passe ne correspond pas');
      return;
    }

    this.saving = true;
    this.auth.updateCredentials({
      currentPassword: this.currentPassword,
      username: this.username.trim(),
      name: this.name.trim(),
      newPassword: this.newPassword || undefined
    }).subscribe({
      next: (res) => {
        this.saving = false;
        this.currentPassword = '';
        this.newPassword = '';
        this.confirmPassword = '';
        this.name = res.admin?.name || this.name;
        this.username = res.admin?.username || this.username;
        this.toast.success('Identifiants mis à jour');
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.error || 'Mise à jour impossible');
      }
    });
  }
}
