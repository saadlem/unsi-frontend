import {
  AfterViewInit,
  Directive,
  ElementRef,
  HostBinding,
  Input,
  effect,
  inject
} from '@angular/core';
import { PageCustomizationService, PageSectionSetting } from '../services/page-customization.service';
import { PageSectionDef, pageSchema } from '../data/page-customization';

/**
 * Applies the admin customization of a page: colors through CSS variables and
 * section visibility / ordering on the page DOM.
 *
 * Usage: `<article class="..." appPageTheme="faq">`.
 */
@Directive({
  selector: '[appPageTheme]',
  standalone: true
})
export class PageThemeDirective implements AfterViewInit {
  @Input() appPageTheme = '';

  private el = inject(ElementRef<HTMLElement>);
  private customization = inject(PageCustomizationService);
  private ready = false;

  private get colors() {
    return this.customization.colors(this.appPageTheme);
  }

  @HostBinding('attr.data-page-theme') get themeSlug(): string | null {
    return this.appPageTheme || null;
  }

  @HostBinding('style.--page-title') get titleColor(): string | null {
    return this.colors.title || null;
  }

  @HostBinding('style.--page-text') get textColor(): string | null {
    return this.colors.text || null;
  }

  @HostBinding('style.--page-accent') get accentColor(): string | null {
    return this.colors.accent || null;
  }

  @HostBinding('style.--page-bg') get backgroundColor(): string | null {
    return this.colors.background || null;
  }

  @HostBinding('class.has-page-title') get hasTitle(): boolean {
    return !!this.colors.title;
  }

  @HostBinding('class.has-page-text') get hasText(): boolean {
    return !!this.colors.text;
  }

  @HostBinding('class.has-page-accent') get hasAccent(): boolean {
    return !!this.colors.accent;
  }

  @HostBinding('class.has-page-bg') get hasBg(): boolean {
    return !!this.colors.background;
  }

  constructor() {
    effect(() => {
      const sections = this.customization.sections(this.appPageTheme);
      if (this.ready) this.applySections(sections);
    });
  }

  ngAfterViewInit(): void {
    this.ready = true;
    this.applySections(this.customization.sections(this.appPageTheme));
  }

  private applySections(settings: PageSectionSetting[]): void {
    const schema = pageSchema(this.appPageTheme);
    if (!schema?.sections.length) return;

    const host = this.el.nativeElement as HTMLElement;
    const byId = new Map(settings.map((s) => [s.id, s]));
    const order = new Map<string, number>();
    settings.forEach((s, i) => order.set(s.id, i));
    schema.sections.forEach((def, i) => {
      if (!order.has(def.id)) order.set(def.id, settings.length + i);
    });

    // Visibility
    for (const def of schema.sections) {
      const enabled = byId.get(def.id)?.enabled !== false;
      host.querySelectorAll<HTMLElement>(def.selector).forEach((node) => {
        node.style.display = enabled ? '' : 'none';
      });
    }

    // Ordering: sections are permuted among their own DOM slots, so the rest
    // of the page keeps its structure.
    const groups = new Map<HTMLElement, Map<HTMLElement, number>>();
    for (const def of schema.sections) {
      host.querySelectorAll<HTMLElement>(def.selector).forEach((node) => {
        const parent = node.parentElement;
        if (!parent) return;
        if (!groups.has(parent)) groups.set(parent, new Map());
        groups.get(parent)!.set(node, order.get(def.id) ?? 999);
      });
    }

    for (const [parent, items] of groups) {
      if (items.size < 2) continue;
      const children = Array.from(parent.children) as HTMLElement[];
      const slots = children.filter((child) => items.has(child));
      const desired = [...slots].sort((a, b) => (items.get(a) ?? 0) - (items.get(b) ?? 0));
      const newOrder = children.map((child) => {
        const slot = slots.indexOf(child);
        return slot === -1 ? child : desired[slot];
      });
      if (newOrder.some((child, i) => child !== children[i])) {
        for (const child of newOrder) parent.appendChild(child);
      }
    }
  }
}
