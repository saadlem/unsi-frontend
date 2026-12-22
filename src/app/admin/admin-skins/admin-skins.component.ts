import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { SiteSkin, SkinService, normalizeSkin } from '../../services/skin.service';

interface SkinOption {
  value: SiteSkin;
  label: string;
  desc: string;
  icon: string;
}

@Component({
  selector: 'app-admin-skins',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-skins.component.html',
  styleUrl: './admin-skins.component.css'
})
export class AdminSkinsComponent implements OnInit {
  private http = inject(HttpClient);
  private skins = inject(SkinService);

  selected: SiteSkin = 'none';
  saving = false;
  saved = false;
  error = '';

  options: SkinOption[] = [
    { value: 'none', label: 'Aucun', desc: 'Le thème UNSI habituel', icon: '✦' },
    { value: 'christmas', label: 'Noël', desc: 'Neige animée, sapin et Jingle Bells', icon: '🎄' },
    { value: 'ramadan', label: 'Ramadan', desc: 'Lanternes suspendues et étoiles animées', icon: '🌙' },
    { value: 'eid_fitr', label: 'Aïd el-Fitr', desc: 'Étincelles de fête animées', icon: '✨' },
    { value: 'eid_adha', label: 'Aïd el-Adha', desc: 'Lanternes qui s’élèvent et musique Eid Qurban', icon: '🏮' }
  ];

  ngOnInit(): void {
    this.http.get<{ skin?: string }>('/api/admin/site-skin').subscribe({
      next: (data) => (this.selected = normalizeSkin(data?.skin)),
      error: () => (this.error = 'Impossible de charger l’habillage.')
    });
  }

  select(skin: SiteSkin): void {
    this.selected = skin;
    this.saved = false;
    this.error = '';
  }

  save(): void {
    this.saving = true;
    this.saved = false;
    this.error = '';
    this.http.put<{ skin: string }>('/api/admin/site-skin', { skin: this.selected }).subscribe({
      next: (data) => {
        this.selected = normalizeSkin(data?.skin);
        this.skins.setSkin(this.selected);
        this.saving = false;
        this.saved = true;
        setTimeout(() => (this.saved = false), 3000);
      },
      error: () => {
        this.saving = false;
        this.error = 'Enregistrement impossible.';
      }
    });
  }
}
