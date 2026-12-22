import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PagesService, SitePage } from '../../services/pages.service';
import { TranslateService } from '../../services/translate.service';
import {
  EMPTY_PAGE_COLORS,
  PageColors,
  PageCustomizationService,
  PageSectionSetting
} from '../../services/page-customization.service';
import {
  PAGE_COLOR_FIELDS,
  PageCustomizationSchema,
  pageSchema
} from '../../data/page-customization';
import { forkJoin, of } from 'rxjs';

@Component({
  selector: 'app-admin-pages',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './admin-pages.component.html',
  styleUrl: './admin-pages.component.css'
})
export class AdminPagesComponent implements OnInit {
  private pagesService = inject(PagesService);
  private customization = inject(PageCustomizationService);
  readonly ts = inject(TranslateService);

  readonly colorFields = PAGE_COLOR_FIELDS;

  editing: SitePage | null = null;
  editorTab: 'content' | 'colors' | 'sections' = 'content';
  editorSaving = false;
  editorSaved = false;
  editorError = '';
  textSearch = '';
  draftTexts: Record<string, string> = {};
  draftColors: PageColors = { ...EMPTY_PAGE_COLORS };
  draftSections: PageSectionSetting[] = [];
  private originalTexts: Record<string, string> = {};

  pages: SitePage[] = [];
  loading = true;
  saving = false;
  saved = false;
  error = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    // Public read endpoint — works even if admin JWT is stale
    this.pagesService.load().subscribe({
      next: (data) => {
        this.pages = (data || []).map((p) => ({ ...p }));
        this.loading = false;
        if (!this.pages.length) {
          this.error = 'Aucune page configurée côté serveur.';
        }
      },
      error: () => {
        this.loading = false;
        this.error = 'Impossible de charger les pages.';
      }
    });
  }

  save(): void {
    this.saving = true;
    this.saved = false;
    this.error = '';
    this.pagesService.adminSave(this.pages).subscribe({
      next: (data) => {
        this.pages = (data || []).map((p) => ({ ...p }));
        this.saving = false;
        this.saved = true;
        setTimeout(() => (this.saved = false), 3000);
      },
      error: (err) => {
        this.saving = false;
        if (err?.status === 401) {
          this.error = 'Session expirée. Reconnectez-vous, puis réessayez.';
        } else {
          this.error = 'Enregistrement impossible.';
        }
      }
    });
  }

  schemaFor(page: SitePage): PageCustomizationSchema | undefined {
    return pageSchema(page.slug);
  }

  openEditor(page: SitePage): void {
    const schema = pageSchema(page.slug);
    if (!schema) return;

    this.editing = page;
    this.editorTab = 'content';
    this.editorError = '';
    this.editorSaved = false;
    this.textSearch = '';

    this.originalTexts = {};
    this.draftTexts = {};
    for (const group of schema.textGroups) {
      for (const prefix of group.prefixes) {
        for (const key of this.ts.frKeys(prefix)) {
          if (key in this.originalTexts) continue;
          const value = this.customization.text(key) || '';
          this.originalTexts[key] = value;
          this.draftTexts[key] = value;
        }
      }
    }

    this.draftColors = { ...EMPTY_PAGE_COLORS, ...this.customization.colors(page.slug) };

    const saved = this.customization.sections(page.slug);
    const savedIds = new Set(saved.map((s) => s.id));
    this.draftSections = [
      ...saved
        .filter((s) => schema.sections.some((d) => d.id === s.id))
        .map((s) => ({ id: s.id, enabled: s.enabled !== false })),
      ...schema.sections
        .filter((d) => !savedIds.has(d.id))
        .map((d) => ({ id: d.id, enabled: true }))
    ];
  }

  closeEditor(): void {
    this.editing = null;
  }

  textGroups(): { label: string; keys: string[] }[] {
    const schema = this.editing ? pageSchema(this.editing.slug) : undefined;
    if (!schema) return [];
    const seen = new Set<string>();
    const groups: { label: string; keys: string[] }[] = [];
    for (const group of schema.textGroups) {
      const keys: string[] = [];
      for (const prefix of group.prefixes) {
        for (const key of this.ts.frKeys(prefix)) {
          if (seen.has(key)) continue;
          seen.add(key);
          keys.push(key);
        }
      }
      if (keys.length) groups.push({ label: group.label, keys });
    }
    return groups;
  }

  matchesSearch(key: string): boolean {
    const term = this.textSearch.trim().toLowerCase();
    if (!term) return true;
    return key.toLowerCase().includes(term) || this.ts.fr(key).toLowerCase().includes(term);
  }

  sectionLabel(id: string): string {
    return pageSchema(this.editing?.slug || '')?.sections.find((s) => s.id === id)?.label || id;
  }

  moveDraftSection(index: number, dir: -1 | 1): void {
    const target = index + dir;
    if (target < 0 || target >= this.draftSections.length) return;
    const copy = [...this.draftSections];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    this.draftSections = copy;
  }

  toggleDraftSection(section: PageSectionSetting): void {
    section.enabled = !section.enabled;
  }

  setColor(key: keyof PageColors, value: string): void {
    this.draftColors = { ...this.draftColors, [key]: value };
  }

  resetColor(key: keyof PageColors): void {
    this.draftColors = { ...this.draftColors, [key]: '' };
  }

  saveEditor(): void {
    if (!this.editing || this.editorSaving) return;
    const page = this.editing;

    const payload: Record<string, string> = {};
    for (const [key, raw] of Object.entries(this.draftTexts)) {
      const value = String(raw ?? '').trim();
      if (value !== (this.originalTexts[key] || '')) payload[key] = value;
    }

    this.editorSaving = true;
    this.editorSaved = false;
    this.editorError = '';

    forkJoin({
      texts: Object.keys(payload).length ? this.customization.adminSaveTexts(payload) : of(null),
      page: this.customization.adminSavePage(page.slug, this.draftColors, this.draftSections)
    }).subscribe({
      next: () => {
        this.originalTexts = { ...this.originalTexts, ...payload };
        this.editorSaving = false;
        this.editorSaved = true;
        setTimeout(() => (this.editorSaved = false), 3000);
      },
      error: (err) => {
        this.editorSaving = false;
        this.editorError =
          err?.status === 401
            ? 'Session expirée. Reconnectez-vous, puis réessayez.'
            : 'Enregistrement impossible.';
      }
    });
  }

  toggle(page: SitePage, key: 'enabled' | 'showInNav' | 'showInFooter'): void {
    page[key] = !page[key];
    if (!page.enabled) {
      page.showInNav = false;
      page.showInFooter = false;
    }
  }
}
