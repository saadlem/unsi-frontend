import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { SiteSkin, SkinService, normalizeSkin } from '../../services/skin.service';

interface SkinOption {
  value: SiteSkin;
  label: string;
  desc: string;
  icon: string;
  color: string;
  bg: string;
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
    { value: 'none', label: 'Aucun', desc: 'Le thème UNSI habituel', icon: '✦', color: '#A00812', bg: '#FCE4EC' },
    { value: 'christmas', label: 'Noël', desc: 'Neige, sapin et Jingle Bells', icon: '🎄', color: '#1B4D3E', bg: '#E5F2EA' },
    { value: 'ramadan', label: 'Ramadan', desc: 'Lanternes suspendues et étoiles', icon: '🌙', color: '#1B2A4A', bg: '#E8EEF8' },
    { value: 'eid_fitr', label: 'Aïd el-Fitr', desc: 'Étincelles de fête', icon: '✨', color: '#1F7A4D', bg: '#E7F6EE' },
    { value: 'eid_adha', label: 'Aïd el-Adha', desc: 'Lanternes qui s’élèvent et musique Eid Qurban', icon: '🏮', color: '#8C3A2F', bg: '#F8EBE6' }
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
