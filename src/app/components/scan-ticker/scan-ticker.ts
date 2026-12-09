import { isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, inject, PLATFORM_ID, signal } from '@angular/core';
import { ScanHistoryService } from '../../core/services/scan-history.service';

interface TickerItem {
  id: string;
  phishing: boolean;
  missing?: boolean;
  action: string;
  connector: string | null;
  subject: string | null;
  host: string;
  when: string;
  sample: boolean;
}

const MIN_ITEMS = 4;
const MAX_ITEMS = 12;
const SECONDS_PER_ITEM = 7;

/** Clearly labelled placeholders shown only until the user has enough real scans. */
const SAMPLE_ITEMS: readonly Omit<TickerItem, 'when'>[] = [
  { id: 's1', phishing: false, action: 'link verified safe', connector: 'with', subject: '3% risk', host: 'www.wikipedia.org', sample: true },
  { id: 's2', phishing: true, action: 'phishing flagged', connector: 'with', subject: '97% risk', host: 'secure-login.paypal.com.example.net', sample: true },
  { id: 's3', phishing: true, action: 'raw IP lure blocked', connector: 'at', subject: '192.168.10.24', host: '192.168.10.24/bank/signin', sample: true },
  { id: 's4', phishing: false, action: 'link verified safe', connector: 'with', subject: '6% risk', host: 'github.com', sample: true },
];

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function timeAgo(iso: string, now: number): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return 'recently';
  const seconds = Math.round((then - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const abs = Math.abs(seconds);
  if (abs < 45) return 'just now';
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour');
  return rtf.format(Math.round(seconds / 86400), 'day');
}

@Component({
  selector: 'app-scan-ticker',
  standalone: true,
  templateUrl: './scan-ticker.html',
  styleUrl: './scan-ticker.css',
})
export class ScanTickerComponent {
  private readonly history = inject(ScanHistoryService);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly paused = signal(false);
  private readonly now = signal(Date.now());

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const id = window.setInterval(() => this.now.set(Date.now()), 30_000);
      inject(DestroyRef).onDestroy(() => window.clearInterval(id));
    }
  }

  protected readonly items = computed<TickerItem[]>(() => {
    const now = this.now();
    const real: TickerItem[] = this.history
      .entries()
      .slice(0, MAX_ITEMS)
      .map((e) => {
        if (e.outcome === 'not_found') {
          return {
            id: e.id,
            phishing: false,
            missing: true,
            action: 'website not found',
            connector: null,
            subject: null,
            host: e.host ?? hostOf(e.normalizedUrl),
            when: timeAgo(e.checkedAt, now),
            sample: false,
          };
        }
        const phishing = e.predictedLabel === 1;
        const country = e.geo?.country ?? null;
        return {
          id: e.id,
          phishing,
          action: phishing ? 'phishing flagged' : 'link verified safe',
          connector: country ? 'in' : 'with',
          subject: country ?? `${Math.round((e.probability ?? 0) * 100)}% risk`,
          host: e.host ?? hostOf(e.normalizedUrl),
          when: timeAgo(e.checkedAt, now),
          sample: false,
        };
      });

    const padding = SAMPLE_ITEMS.slice(0, Math.max(0, MIN_ITEMS - real.length)).map((s) => ({
      ...s,
      when: 'sample',
    }));
    return [...real, ...padding];
  });

  protected readonly duration = computed(() => `${(this.items().length + 1) * SECONDS_PER_ITEM}s`);

  protected togglePaused(): void {
    this.paused.update((p) => !p);
  }
}
