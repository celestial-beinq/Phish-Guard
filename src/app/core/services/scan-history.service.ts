import { isPlatformBrowser } from '@angular/common';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { ScanResponse } from '../models/prediction.model';
import { ScanHistoryEntry } from '../models/scan-history.model';

const STORAGE_KEY = 'phishguard_scan_history_v1';
/** High enough that history is effectively kept for good; ~1–2 KB per entry fits well inside browser storage. */
const MAX_ENTRIES = 1000;

/**
 * Manages recent URL inspection history in browser storage for quick review and re-checks.
 */
@Injectable({ providedIn: 'root' })
export class ScanHistoryService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly entriesSignal = signal<ScanHistoryEntry[]>(this.loadFromStorage());
  private persistenceRequested = false;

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
            deepScanned: !!result.deepScan,
          };

    const next = [entry, ...this.entriesSignal()].slice(0, MAX_ENTRIES);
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

    if (entries.length > 0) {
      this.requestPersistentStorage();
    }

    // If storage is full, drop the oldest quarter and retry rather than losing the newest scan.
    let toSave = entries;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
        if (toSave.length !== entries.length) {
          this.entriesSignal.set(toSave);
        }
        return;
      } catch {
        if (toSave.length <= 1) return; // private mode or storage disabled
        toSave = toSave.slice(0, Math.ceil(toSave.length * 0.75));
      }
    }
  }

  /**
   * Asks the browser to mark this site's storage as persistent, so it is not
   * evicted automatically (e.g. when the disk runs low). The user can still
   * clear it themselves. Chrome/Edge grant it silently for sites people use;
   * Firefox may show a prompt, so this runs once, on the first saved scan.
   */
  private requestPersistentStorage(): void {
    if (this.persistenceRequested || !navigator.storage?.persist) {
      return;
    }
    this.persistenceRequested = true;
    navigator.storage
      .persisted()
      .then((already) => already || navigator.storage.persist())
      .catch(() => undefined);
  }
}
