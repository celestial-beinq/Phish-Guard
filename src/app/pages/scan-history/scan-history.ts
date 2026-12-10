import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ScanHistoryEntry } from '../../core/models/scan-history.model';
import { ScanHistoryService } from '../../core/services/scan-history.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state';
import { PercentFormatPipe } from '../../shared/pipes/percent-format.pipe';

type HistoryFilter = 'all' | 'phishing' | 'legitimate' | 'not_found';
type EntryStatus = 'unsafe' | 'safe' | 'missing';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-scan-history-page',
  standalone: true,
  imports: [CommonModule, EmptyStateComponent, PercentFormatPipe],
  templateUrl: './scan-history.html',
  styleUrl: './scan-history.css',
})
export class ScanHistoryPageComponent {
  protected readonly historyService = inject(ScanHistoryService);
  private readonly router = inject(Router);

  protected readonly activeFilter = signal<HistoryFilter>('all');
  private readonly requestedPage = signal(1);

  /** Summary cells; share is the % of all checks. */
  protected readonly summary = computed(() => {
    const h = this.historyService;
    const total = h.totalScans();
    const share = (n: number) => (total ? Math.round((n / total) * 100) : 0);
    return [
      { key: 'unsafe' as const, label: 'Unsafe', count: h.phishingCount(), share: share(h.phishingCount()) },
      { key: 'safe' as const, label: 'Safe', count: h.legitimateCount(), share: share(h.legitimateCount()) },
      { key: 'missing' as const, label: 'Not found', count: h.notFoundCount(), share: share(h.notFoundCount()) },
    ];
  });

  protected readonly filters = computed<{ key: HistoryFilter; label: string; count: number }[]>(() => {
    const h = this.historyService;
    return [
      { key: 'all', label: 'All', count: h.totalScans() },
      { key: 'phishing', label: 'Unsafe', count: h.phishingCount() },
      { key: 'legitimate', label: 'Safe', count: h.legitimateCount() },
      { key: 'not_found', label: 'Not found', count: h.notFoundCount() },
    ];
  });

  protected readonly filteredEntries = computed(() => {
    const entries = this.historyService.entries();
    switch (this.activeFilter()) {
      case 'phishing':
        return entries.filter((item) => item.predictedLabel === 1);
      case 'legitimate':
        return entries.filter((item) => item.predictedLabel === 0);
      case 'not_found':
        return entries.filter((item) => item.outcome === 'not_found');
      default:
        return entries;
    }
  });

  // Pagination
  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredEntries().length / PAGE_SIZE)),
  );
  /** Clamped, so removing the last row on a page falls back to the previous page. */
  protected readonly page = computed(() => Math.min(this.requestedPage(), this.totalPages()));
  protected readonly pageEntries = computed(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return this.filteredEntries().slice(start, start + PAGE_SIZE);
  });
  protected readonly rangeStart = computed(() =>
    this.filteredEntries().length ? (this.page() - 1) * PAGE_SIZE + 1 : 0,
  );
  protected readonly rangeEnd = computed(() =>
    Math.min(this.page() * PAGE_SIZE, this.filteredEntries().length),
  );
  protected readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, i) => i + 1),
  );

  protected setFilter(filter: HistoryFilter): void {
    this.activeFilter.set(filter);
    this.requestedPage.set(1);
  }

  protected goToPage(page: number): void {
    this.requestedPage.set(Math.min(Math.max(1, page), this.totalPages()));
  }

  protected statusOf(entry: ScanHistoryEntry): EntryStatus {
    if (entry.outcome === 'not_found') return 'missing';
    return entry.predictedLabel === 1 ? 'unsafe' : 'safe';
  }

  protected rescan(url: string): void {
    void this.router.navigate(['/'], { queryParams: { url } });
  }
}
