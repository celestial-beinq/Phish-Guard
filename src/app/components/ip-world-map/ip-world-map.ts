import { isPlatformBrowser } from '@angular/common';
import { Component, computed, inject, input, PLATFORM_ID } from '@angular/core';
import {
  TIME_ZONE_LOCATIONS,
  WORLD_LAND_ROWS,
  WORLD_MAP_LAT_BOTTOM,
  WORLD_MAP_LAT_TOP,
} from '../../core/config/world-map-data';

export interface MapScanNode {
  id: string;
  host: string;
  ip: string | null;
  phishing: boolean;
  country: string | null;
  countryCode: string | null;
  lat: number | null;
  lon: number | null;
}

export interface MapOrigin {
  countryCode: string;
  country: string;
  lat: number;
  lon: number;
}

interface Point {
  x: number;
  y: number;
}

interface ArcView {
  id: string;
  d: string;
  phishing: boolean;
  delay: string;
}

interface MarkerView {
  key: string;
  x: number;
  y: number;
  phishing: boolean;
}

interface EndpointView {
  key: string;
  x: number;
  y: number;
  labelX: number;
  labelY: number;
  anchor: 'start' | 'end' | 'middle';
  title: string;
  detail: string;
  phishing: boolean;
}

const CELL = 6;
const COLS = WORLD_LAND_ROWS[0].length;
const ROWS = WORLD_LAND_ROWS.length;
export const MAP_WIDTH = COLS * CELL;
export const MAP_HEIGHT = ROWS * CELL;
const MAX_ARCS = 10;

function project(lat: number, lon: number): Point {
  const x = ((lon + 180) / 360) * MAP_WIDTH;
  const y = ((WORLD_MAP_LAT_TOP - lat) / (WORLD_MAP_LAT_TOP - WORLD_MAP_LAT_BOTTOM)) * MAP_HEIGHT;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

/** All land dots as one path of zero-length round-capped segments (cheap to render). */
const LAND_PATH = WORLD_LAND_ROWS.map((row, r) => {
  let d = '';
  for (let c = 0; c < row.length; c++) {
    if (row[c] === '1') d += `M${c * CELL + CELL / 2} ${r * CELL + CELL / 2}h0`;
  }
  return d;
}).join('');

/** Faint graticule every 30° like a radar chart. */
const GRID_LINES = (() => {
  const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
  for (let lon = -150; lon < 180; lon += 30) {
    const { x } = project(0, lon);
    lines.push({ x1: x, y1: 0, x2: x, y2: MAP_HEIGHT });
  }
  for (let lat = 60; lat > WORLD_MAP_LAT_BOTTOM; lat -= 30) {
    const { y } = project(lat, 0);
    lines.push({ x1: 0, y1: y, x2: MAP_WIDTH, y2: y });
  }
  return lines;
})();

function countryName(code: string): string {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Approximate the viewer's country from the browser time zone (no network request). */
export function detectOriginFromTimeZone(): MapOrigin | null {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const hit = zone ? TIME_ZONE_LOCATIONS[zone] : undefined;
    if (!hit) return null;
    const [countryCode, lat, lon] = hit;
    return { countryCode, country: countryName(countryCode), lat, lon };
  } catch {
    return null;
  }
}

@Component({
  selector: 'app-ip-world-map',
  standalone: true,
  templateUrl: './ip-world-map.html',
  styleUrl: './ip-world-map.css',
})
export class IpWorldMapComponent {
  readonly nodes = input<readonly MapScanNode[]>([]);

  private readonly platformId = inject(PLATFORM_ID);

  protected readonly width = MAP_WIDTH;
  protected readonly height = MAP_HEIGHT;
  protected readonly landPath = LAND_PATH;
  protected readonly gridLines = GRID_LINES;
  protected readonly dotSize = CELL * 0.55;

  protected readonly origin: MapOrigin | null = isPlatformBrowser(this.platformId)
    ? detectOriginFromTimeZone()
    : null;

  protected readonly originPoint = computed<Point | null>(() =>
    this.origin ? project(this.origin.lat, this.origin.lon) : null,
  );

  private readonly located = computed(() =>
    this.nodes()
      .filter((n) => n.lat !== null && n.lon !== null)
      .slice(0, MAX_ARCS),
  );

  protected readonly arcs = computed<ArcView[]>(() => {
    const o = this.originPoint();
    if (!o) return [];

    return this.located().map((node, i) => {
      const t = project(node.lat as number, node.lon as number);
      const dx = t.x - o.x;
      const dy = t.y - o.y;
      const dist = Math.hypot(dx, dy);
      let d: string;

      if (dist < 14) {
        // Same place as the viewer: draw a small loop above the point.
        const h = 34 + (i % 3) * 8;
        d = `M${o.x} ${o.y}C${o.x - 26} ${o.y - h} ${o.x + 26} ${o.y - h} ${t.x} ${t.y}`;
      } else {
        // Raised quadratic curve; spread repeated arcs slightly so they fan out.
        const lift = Math.min(dist * 0.32, 150) + (i % 4) * 6;
        const cx = (o.x + t.x) / 2;
        const cy = (o.y + t.y) / 2 - lift;
        d = `M${o.x} ${o.y}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${t.x} ${t.y}`;
      }

      return { id: node.id, d, phishing: node.phishing, delay: `${(i * 0.45).toFixed(2)}s` };
    });
  });

  /** One marker per distinct server location. */
  protected readonly markers = computed<MarkerView[]>(() => {
    const seen = new Map<string, MarkerView>();
    for (const node of this.located()) {
      const p = project(node.lat as number, node.lon as number);
      const key = `${p.x},${p.y}`;
      const prev = seen.get(key);
      seen.set(key, { key, x: p.x, y: p.y, phishing: (prev?.phishing ?? false) || node.phishing });
    }
    return [...seen.values()];
  });

  /** One label per destination country (avoids stacked duplicate labels). */
  protected readonly endpoints = computed<EndpointView[]>(() => {
    const groups = new Map<string, MapScanNode[]>();
    for (const node of this.located()) {
      const key = node.countryCode ?? `${node.lat},${node.lon}`;
      groups.set(key, [...(groups.get(key) ?? []), node]);
    }

    const views: EndpointView[] = [];
    for (const [key, list] of groups) {
      const first = list[0];
      const p = project(first.lat as number, first.lon as number);
      const phishing = list.some((n) => n.phishing);
      const detail =
        list.length === 1 ? (first.ip ?? first.host) : `${list.length} sites`;
      const anchor = p.x > MAP_WIDTH - 140 ? 'end' : p.x < 140 ? 'start' : 'middle';
      views.push({
        key,
        x: p.x,
        y: p.y,
        labelX: p.x,
        labelY: p.y - 30,
        anchor,
        title: first.country ?? key,
        detail,
        phishing,
      });
    }

    // If a label would collide with an earlier one, flip it below its own marker.
    views.sort((a, b) => a.labelY - b.labelY);
    const overlaps = (a: EndpointView, b: EndpointView) =>
      Math.abs(a.labelX - b.labelX) < 120 && Math.abs(a.labelY - b.labelY) < 30;
    for (let i = 1; i < views.length; i++) {
      const b = views[i];
      if (views.slice(0, i).some((a) => overlaps(a, b))) {
        b.labelY = b.y + 22;
      }
    }
    return views;
  });

  protected readonly ariaLabel = computed(() => {
    const parts = this.located().map(
      (n) => `${n.host} (${n.ip ?? 'no IP'}) in ${n.country ?? 'unknown country'}`,
    );
    const from = this.origin ? `from ${this.origin.country} ` : '';
    return parts.length
      ? `World map of scanned hosts ${from}to: ${parts.join('; ')}`
      : 'World map of scanned hosts (none located yet)';
  });
}
