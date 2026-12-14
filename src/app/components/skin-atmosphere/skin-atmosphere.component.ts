import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
  inject
} from '@angular/core';
import { PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { SiteSkin } from '../../services/skin.service';

interface Particle {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  wobble: number;
  wobbleSpeed: number;
  opacity: number;
  life: number;
  hue: string;
}

@Component({
  selector: 'app-skin-atmosphere',
  standalone: true,
  template: `<canvas #canvas class="atmosphere" aria-hidden="true"></canvas>`,
  styles: [`
    :host { display: block; }
    .atmosphere {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 260;
    }
  `]
})
export class SkinAtmosphereComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() skin: SiteSkin = 'none';
  @ViewChild('canvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  private platformId = inject(PLATFORM_ID);
  private frame = 0;
  private particles: Particle[] = [];
  private width = 0;
  private height = 0;
  private dpr = 1;
  private running = false;
  private resizeObserver?: ResizeObserver;

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.running = true;
    this.resize();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(document.documentElement);
    this.tick();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['skin'] && this.running) this.seed();
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.frame);
    this.resizeObserver?.disconnect();
  }

  private resize(): void {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    canvas.width = Math.floor(this.width * this.dpr);
    canvas.height = Math.floor(this.height * this.dpr);
    canvas.style.width = `${this.width}px`;
    canvas.style.height = `${this.height}px`;
    this.seed();
  }

  private seed(): void {
    const count =
      this.skin === 'christmas' ? Math.round(Math.min(160, Math.max(70, this.width / 10))) :
      this.skin === 'ramadan' ? Math.round(Math.min(28, Math.max(10, this.width / 70))) :
      this.skin === 'eid_fitr' ? Math.round(Math.min(70, Math.max(36, this.width / 22))) :
      Math.round(Math.min(18, Math.max(8, this.width / 110)));
    this.particles = Array.from({ length: count }, () => this.make(true));
  }

  private make(anywhere: boolean): Particle {
    const gold = Math.random() > 0.45 ? '#F6E7C1' : '#FFFFFF';
    if (this.skin === 'ramadan') {
      return {
        x: 40 + Math.random() * Math.max(40, this.width - 80),
        y: 70 + Math.random() * Math.min(220, this.height * 0.28),
        r: 0.85 + Math.random() * 0.55,
        speed: 0,
        drift: (Math.random() - 0.5) * 14,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.008 + Math.random() * 0.01,
        opacity: 0.75 + Math.random() * 0.25,
        life: 1,
        hue: Math.random() > 0.35 ? '#E7C56A' : '#F4E2A8'
      };
    }
    if (this.skin === 'eid_fitr') {
      return {
        x: Math.random() * this.width,
        y: anywhere ? Math.random() * this.height : this.height * (0.35 + Math.random() * 0.5),
        r: 1.2 + Math.random() * 2.2,
        speed: -(0.25 + Math.random() * 0.7),
        drift: (Math.random() - 0.5) * 0.6,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.02 + Math.random() * 0.04,
        opacity: 0.2 + Math.random() * 0.8,
        life: 40 + Math.random() * 80,
        hue: Math.random() > 0.5 ? '#F6E7C1' : '#FFF8EA'
      };
    }
    if (this.skin === 'eid_adha') {
      return {
        x: Math.random() * this.width,
        y: anywhere ? Math.random() * this.height : this.height + 20,
        r: 0.7 + Math.random() * 0.5,
        speed: -(0.35 + Math.random() * 0.45),
        drift: (Math.random() - 0.5) * 0.35,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.01 + Math.random() * 0.015,
        opacity: 0.8,
        life: 1,
        hue: Math.random() > 0.4 ? '#C46A55' : '#E7C56A'
      };
    }
    const r = Math.random() < 0.18 ? 2.4 + Math.random() * 2.8 : 0.6 + Math.random() * 1.6;
    return {
      x: Math.random() * this.width,
      y: anywhere ? Math.random() * this.height : -r * 4,
      r,
      speed: 0.35 + Math.random() * 1.15 + r * 0.18,
      drift: (Math.random() - 0.5) * 0.45,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.004 + Math.random() * 0.012,
      opacity: 0.35 + Math.random() * 0.55,
      life: 1,
      hue: gold
    };
  }

  private tick = (): void => {
    const canvas = this.canvasRef?.nativeElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);

    if (this.skin === 'ramadan') this.drawRamadan(ctx);
    else if (this.skin === 'eid_fitr') this.drawSparkles(ctx);
    else if (this.skin === 'eid_adha') this.drawSkyLanterns(ctx);
    else this.drawSnow(ctx);

    this.frame = requestAnimationFrame(this.tick);
  };

  private drawSnow(ctx: CanvasRenderingContext2D): void {
    for (const flake of this.particles) {
      flake.wobble += flake.wobbleSpeed;
      flake.y += flake.speed;
      flake.x += flake.drift + Math.sin(flake.wobble) * 0.35;
      if (flake.y > this.height + 8) Object.assign(flake, this.make(false));
      if (flake.x < -10) flake.x = this.width + 10;
      if (flake.x > this.width + 10) flake.x = -10;
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,255,255,${flake.opacity})`;
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
      ctx.fill();
      if (flake.r > 2.2) {
        ctx.beginPath();
        ctx.fillStyle = `rgba(255,255,255,${flake.opacity * 0.25})`;
        ctx.arc(flake.x, flake.y, flake.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawRamadan(ctx: CanvasRenderingContext2D): void {
    for (const lantern of this.particles) {
      lantern.wobble += lantern.wobbleSpeed;
      const sway = Math.sin(lantern.wobble) * lantern.drift;
      const x = lantern.x + sway;
      const y = lantern.y;
      ctx.strokeStyle = 'rgba(231, 197, 106, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lantern.x, 0);
      ctx.quadraticCurveTo(lantern.x + sway * 0.4, y * 0.45, x, y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 214, 140, 0.18)';
      ctx.beginPath();
      ctx.arc(x, y + 22, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lantern.hue;
      ctx.beginPath();
      ctx.ellipse(x, y + 22, 11, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F8E7B0';
      ctx.fillRect(x - 8, y + 6, 16, 4);
      ctx.beginPath();
      ctx.arc(x, y + 38, 3, 0, Math.PI * 2);
      ctx.fill();
      this.star(ctx, x + 18, y - 8, 3, 'rgba(255,255,255,0.85)');
    }
  }

  private drawSparkles(ctx: CanvasRenderingContext2D): void {
    for (const spark of this.particles) {
      spark.life -= 1;
      spark.wobble += spark.wobbleSpeed;
      spark.y += spark.speed;
      spark.x += spark.drift + Math.sin(spark.wobble) * 0.4;
      spark.opacity = Math.max(0, spark.life / 90);
      if (spark.life <= 0 || spark.y < -10) Object.assign(spark, this.make(false));
      this.star(ctx, spark.x, spark.y, spark.r * 2.4, `rgba(246, 231, 193, ${spark.opacity})`);
    }
  }

  private drawSkyLanterns(ctx: CanvasRenderingContext2D): void {
    for (const lantern of this.particles) {
      lantern.wobble += lantern.wobbleSpeed;
      lantern.y += lantern.speed;
      lantern.x += lantern.drift + Math.sin(lantern.wobble) * 0.25;
      if (lantern.y < -40) Object.assign(lantern, this.make(false));
      const x = lantern.x;
      const y = lantern.y;
      ctx.fillStyle = 'rgba(231, 197, 106, 0.16)';
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lantern.hue;
      ctx.beginPath();
      ctx.moveTo(x - 8, y + 10);
      ctx.quadraticCurveTo(x, y - 16, x + 8, y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F6E7C1';
      ctx.fillRect(x - 7, y + 8, 14, 3);
    }
  }

  private star(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-size, 0);
    ctx.lineTo(size, 0);
    ctx.moveTo(0, -size);
    ctx.lineTo(0, size);
    ctx.stroke();
    ctx.restore();
  }
}
