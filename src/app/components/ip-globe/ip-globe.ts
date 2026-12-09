import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  PLATFORM_ID,
  viewChild,
} from '@angular/core';

export interface GlobeNode {
  id: string;
  host: string;
  ip: string | null;
  phishing: boolean;
}

type Vec3 = [number, number, number];

const DOT_COUNT = 1800;
const MAX_NODES = 10;
const TILT = -0.38;
const SPIN_SPEED = 0.0016;
/** Screen-space direction the hub always faces (slightly up-left of centre, toward viewer). */
const HUB_VIEW: Vec3 = normalize([-0.18, 0.22, 0.96]);

const BRAND = '#ff1a26';
const INK = '#111111';

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function latLonToVec(lat: number, lon: number): Vec3 {
  const phi = (lat * Math.PI) / 180;
  const lambda = (lon * Math.PI) / 180;
  return [Math.cos(phi) * Math.sin(lambda), Math.sin(phi), Math.cos(phi) * Math.cos(lambda)];
}

/** Deterministic, non-geographic placement: the same IP always lands on the same spot. */
function placeForKey(key: string): Vec3 {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const a = (h >>> 0) / 4294967295;
  const b = (Math.imul(h ^ (h >>> 13), 2246822519) >>> 0) / 4294967295;
  return latLonToVec(-50 + b * 115, -180 + a * 360);
}

function fibonacciSphere(count: number): Vec3[] {
  const pts: Vec3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    pts.push([Math.cos(theta) * r, y, Math.sin(theta) * r]);
  }
  return pts;
}

function slerp(a: Vec3, b: Vec3, t: number): Vec3 {
  const dot = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const omega = Math.acos(dot);
  if (omega < 1e-4) return a;
  const s = Math.sin(omega);
  const k1 = Math.sin((1 - t) * omega) / s;
  const k2 = Math.sin(t * omega) / s;
  return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
}

@Component({
  selector: 'app-ip-globe',
  standalone: true,
  template: `<canvas #canvas class="c-globe-canvas" role="img" [attr.aria-label]="ariaLabel()"></canvas>`,
  styles: `
    :host {
      display: block;
      position: relative;
      width: 100%;
      aspect-ratio: 1 / 1;
    }
    .c-globe-canvas {
      width: 100%;
      height: 100%;
      display: block;
    }
  `,
})
export class IpGlobeComponent {
  readonly nodes = input<readonly GlobeNode[]>([]);

  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  private readonly dots = fibonacciSphere(DOT_COUNT);
  private rotation = 0.6;
  private frame = 0;
  private visible = true;

  constructor() {
    afterNextRender(() => this.start());
  }

  protected ariaLabel(): string {
    const list = this.nodes()
      .slice(0, MAX_NODES)
      .map((n) => `${n.host} ${n.ip ?? 'unresolved'}`)
      .join(', ');
    return list ? `Globe connecting scanned hosts: ${list}` : 'Globe of scanned hosts (none yet)';
  }

  private start(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const canvas = this.canvasRef().nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduceMotion) this.draw(ctx, width, height, 0);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    const io = new IntersectionObserver(([entry]) => (this.visible = entry.isIntersecting));
    io.observe(canvas);

    let start = performance.now();
    const loop = (now: number) => {
      this.frame = requestAnimationFrame(loop);
      if (!this.visible) return;
      const { width, height } = canvas.getBoundingClientRect();
      if (!reduceMotion) this.rotation += SPIN_SPEED;
      this.draw(ctx, width, height, reduceMotion ? 0 : (now - start) / 1000);
    };

    if (reduceMotion) {
      resize();
      // Redraw occasionally so newly scanned nodes still appear.
      const id = window.setInterval(() => {
        const { width, height } = canvas.getBoundingClientRect();
        this.draw(ctx, width, height, 0);
      }, 1000);
      this.destroyRef.onDestroy(() => window.clearInterval(id));
    } else {
      start = performance.now();
      this.frame = requestAnimationFrame(loop);
    }

    this.destroyRef.onDestroy(() => {
      cancelAnimationFrame(this.frame);
      resizeObserver.disconnect();
      io.disconnect();
    });
  }

  private project(p: Vec3, cx: number, cy: number, r: number): { x: number; y: number; z: number } {
    const cosY = Math.cos(this.rotation);
    const sinY = Math.sin(this.rotation);
    const x1 = p[0] * cosY + p[2] * sinY;
    const z1 = -p[0] * sinY + p[2] * cosY;
    const cosX = Math.cos(TILT);
    const sinX = Math.sin(TILT);
    const y2 = p[1] * cosX - z1 * sinX;
    const z2 = p[1] * sinX + z1 * cosX;
    return { x: cx + x1 * r, y: cy - y2 * r, z: z2 };
  }

  /** Inverse of project's rotation: view-space direction -> world-space point. */
  private unproject(v: Vec3): Vec3 {
    const cosX = Math.cos(TILT);
    const sinX = Math.sin(TILT);
    const y = v[1] * cosX + v[2] * sinX;
    const z1 = -v[1] * sinX + v[2] * cosX;
    const cosY = Math.cos(this.rotation);
    const sinY = Math.sin(this.rotation);
    return [v[0] * cosY - z1 * sinY, y, v[0] * sinY + z1 * cosY];
  }

  private draw(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(w, h) * 0.4;

    // Soft halo + sphere body
    const halo = ctx.createRadialGradient(cx, cy, r * 0.7, cx, cy, r * 1.25);
    halo.addColorStop(0, 'rgba(255, 26, 38, 0.08)');
    halo.addColorStop(1, 'rgba(255, 26, 38, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    const body = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(1, '#f6f4f1');
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = body;
    ctx.fill();
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Dot sphere
    for (const d of this.dots) {
      const p = this.project(d, cx, cy, r);
      if (p.z < -0.05) continue;
      const alpha = 0.12 + p.z * 0.38;
      ctx.fillStyle = `rgba(17, 17, 17, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 0.8 + p.z * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    const nodes = this.nodes().slice(0, MAX_NODES);
    const HUB = this.unproject(HUB_VIEW);
    const hub = this.project(HUB, cx, cy, r);

    // Arcs
    nodes.forEach((node, idx) => {
      const target = placeForKey(node.ip ?? node.host);
      const color = node.phishing ? BRAND : INK;
      const steps = 48;
      const pts: { x: number; y: number; z: number }[] = [];
      for (let i = 0; i <= steps; i++) {
        const s = i / steps;
        const base = slerp(HUB, target, s);
        const lift = 1 + Math.sin(Math.PI * s) * 0.14;
        pts.push(this.project([base[0] * lift, base[1] * lift, base[2] * lift], cx, cy, r));
      }

      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const front = (a.z + b.z) / 2 > -0.15;
        ctx.strokeStyle = color;
        ctx.globalAlpha = front ? (node.phishing ? 0.75 : 0.45) : 0.08;
        ctx.lineWidth = node.phishing ? 1.6 : 1.2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Travelling pulse
      const phase = (t * 0.35 + idx * 0.17) % 1;
      const pulse = pts[Math.floor(phase * steps)];
      if (pulse.z > -0.15) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Endpoint + IP label
      const end = this.project(target, cx, cy, r);
      if (end.z > -0.05) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(end.x, end.y, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        if (end.z > 0.2) this.drawLabel(ctx, end.x, end.y, node, w);
      }
    });

    // Hub
    if (hub.z > -0.05) {
      const ring = 6 + ((t * 0.8) % 1) * 10;
      ctx.strokeStyle = `rgba(255, 26, 38, ${(1 - ((t * 0.8) % 1)) * 0.6})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(hub.x, hub.y, ring, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = BRAND;
      ctx.beginPath();
      ctx.arc(hub.x, hub.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  private drawLabel(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    node: GlobeNode,
    w: number,
  ): void {
    const text = node.ip ?? 'unresolved';
    ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
    const tw = ctx.measureText(text).width;
    const padX = 7;
    const bw = tw + padX * 2 + 10;
    const bh = 20;
    let bx = x + 8;
    if (bx + bw > w - 4) bx = x - 8 - bw;
    const by = y - bh - 6;

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = node.phishing ? 'rgba(255, 26, 38, 0.45)' : 'rgba(17, 17, 17, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = node.phishing ? BRAND : '#16a34a';
    ctx.beginPath();
    ctx.arc(bx + padX + 2, by + bh / 2, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = INK;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + padX + 10, by + bh / 2 + 0.5);
  }
}
