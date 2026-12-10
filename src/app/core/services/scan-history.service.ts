import { isPlatformBrowser } from '@angular/common';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { ScanResponse } from '../models/prediction.model';
import { ScanHistoryEntry } from '../models/scan-history.model';

const STORAGE_KEY = 'phishguard_scan_history_v1';
const MAX_ENTRIES = 50;

/**
 * Manages recent URL inspection history in browser storage for quick review and re-checks.
 */
@Injectable({ providedIn: 'root' })
export class ScanHistoryService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly entriesSignal = signal<ScanHistoryEntry[]>(this.loadFromStorage());

  readonly entries = this.entriesSignal.asReadonly();
  readonly totalScans = computed(() => this.entriesSignal().length);
  readonly phishingCount = computed(
    () => this.entriesSignal().filter((item) => item.predictedLabel === 1).length,
  );
  readonly notFoundCount = computed(
    () => this.entriesSignal().filter((item) => item.outcome === 'not_found').length,
  );
  readonly legitimateCount = computed(
    () => this.entriesSignal().filter((item) => item.predictedLabel === 0).length,
  );

  recordPrediction(result: ScanResponse): void {
    const base = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      url: result.url,
      normalizedUrl: result.normalizedUrl,
      checkedAt: result.checkedAt,
      host: result.network?.host,
      ip: result.network?.ip ?? null,
      geo: result.network?.geo ?? null,
    };

    const entry: ScanHistoryEntry =
      result.outcome === 'not_found'
        ? {
            ...base,
            outcome: 'not_found',
            predictedClass: 'Not Found',
            predictedLabel: null,
            probability: null,
            message: result.message,
            features: [],
          }
        : {
            ...base,
            outcome: 'classified',
            host: result.network?.host ?? result.anatomy?.host,
            predictedClass: result.predictedClass,
            predictedLabel: result.predictedLabel,
            probability: result.probability,
            message: result.message,
            features: result.features,
          };

    const next = [entry, ...this.entriesSignal()].slice(0, MAX_ENTRIES);
    this.entriesSignal.set(next);
    this.persist(next);
  }

  /** Updates the latest entry for this URL with the deep-scan verdict (or adds one). */
  recordDeepScan(result: ScanResponse): void {
    if (result.outcome !== 'classified') {
      this.recordPrediction(result);
      return;
    }
    const [latest, ...rest] = this.entriesSignal();
    if (!latest || latest.normalizedUrl !== result.normalizedUrl) {
      this.recordPrediction(result);
      this.markLatestDeepScanned();
      return;
    }
    const next = [
      {
        ...latest,
        predictedClass: result.predictedClass,
        predictedLabel: result.predictedLabel,
        message: result.message,
        deepScanned: true,
      },
      ...rest,
    ];
    this.entriesSignal.set(next);
    this.persist(next);
  }

  private markLatestDeepScanned(): void {
    const [latest, ...rest] = this.entriesSignal();
    if (!latest) return;
    const next = [{ ...latest, deepScanned: true }, ...rest];
    this.entriesSignal.set(next);
    this.persist(next);
  }

  removeEntry(id: string): void {
    const next = this.entriesSignal().filter((item) => item.id !== id);
    this.entriesSignal.set(next);
    this.persist(next);
  }

  clearHistory(): void {
    this.entriesSignal.set([]);
    this.persist([]);
  }

  private loadFromStorage(): ScanHistoryEntry[] {
    if (!isPlatformBrowser(this.platformId)) {
      return [];
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as ScanHistoryEntry[]) : [];
    } catch {
      return [];
    }
  }

  private persist(entries: ScanHistoryEntry[]): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage quota or private-mode failures.
    }
  }
}
