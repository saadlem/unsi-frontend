import {
  Directive,
  ElementRef,
  HostBinding,
  HostListener,
  Input,
  OnDestroy,
  OnInit,
  inject
} from '@angular/core';

/**
 * Lazy-loads images and shows a shimmer skeleton until they are decoded.
 *
 * Usage: `<img appImg ...>` (lazy, default) or `<img appImg="eager" ...>`
 * for above-the-fold images.
 */
@Directive({
  selector: 'img[appImg]',
  standalone: true
})
export class ImgSkeletonDirective implements OnInit, OnDestroy {
  /** 'eager' for above-the-fold images, 'lazy' (default) elsewhere. */
  @Input() appImg = 'lazy';

  private el = inject(ElementRef<HTMLImageElement>);
  private observer?: MutationObserver;

  loaded = false;

  @HostBinding('class.img-skeleton') get skeleton(): boolean {
    return !this.loaded;
  }

  @HostBinding('class.is-loaded') get isLoaded(): boolean {
    return this.loaded;
  }

  ngOnInit(): void {
    const img = this.el.nativeElement as HTMLImageElement;
    img.loading = this.appImg === 'eager' ? 'eager' : 'lazy';
    img.decoding = 'async';
    if (this.appImg !== 'eager') img.setAttribute('fetchpriority', 'low');

    // No source or already cached: no skeleton needed.
    this.loaded = !this.hasSource(img) || (img.complete && img.naturalWidth > 0);

    // Angular can swap [src] (gallery, carousel...): show the skeleton again.
    if (typeof MutationObserver !== 'undefined') {
      this.observer = new MutationObserver(() => {
        this.loaded = !this.hasSource(img) || (img.complete && img.naturalWidth > 0);
      });
      this.observer.observe(img, { attributes: true, attributeFilter: ['src'] });
    }
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  @HostListener('load') onLoad(): void {
    this.loaded = true;
  }

  @HostListener('error') onError(): void {
    // Stop the shimmer even when the image cannot be displayed.
    this.loaded = true;
  }

  private hasSource(img: HTMLImageElement): boolean {
    return Boolean((img.getAttribute('src') || '').trim());
  }
}
