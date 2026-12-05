import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ScanHistoryService } from '../../core/services/scan-history.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge';
import { PercentFormatPipe } from '../../shared/pipes/percent-format.pipe';

type HistoryFilter = 'all' | 'phishing' | 'legitimate';

@Component({
  selector: 'app-scan-history-page',
  standalone: true,
  imports: [CommonModule, EmptyStateComponent, StatusBadgeComponent, PercentFormatPipe],
  templateUrl: './scan-history.html',
  styleUrl: './scan-history.css',
})
export class ScanHistoryPageComponent {
  protected readonly historyService = inject(ScanHistoryService);
  private readonly router = inject(Router);

  protected readonly activeFilter = signal<HistoryFilter>('all');

  protected readonly filteredEntries = computed(() => {
    const entries = this.historyService.entries();
    switch (this.activeFilter()) {
      case 'phishing':
        return entries.filter((item) => item.predictedLabel === 1);
      case 'legitimate':
        return entries.filter((item) => item.predictedLabel === 0);
      default:
        return entries;
    }
  });

  protected setFilter(filter: HistoryFilter): void {
    this.activeFilter.set(filter);
  }

  protected rescan(url: string): void {
    void this.router.navigate(['/'], { queryParams: { url } });
  }
}
