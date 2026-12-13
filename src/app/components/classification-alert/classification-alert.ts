import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { PredictResponse } from '../../core/models/prediction.model';
import {
  DeepScanPanelComponent,
  PAGE_VERDICT_LABELS,
} from '../deep-scan-panel/deep-scan-panel';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge';
import { PercentFormatPipe } from '../../shared/pipes/percent-format.pipe';

@Component({
  selector: 'app-classification-alert',
  standalone: true,
  imports: [CommonModule, StatusBadgeComponent, PercentFormatPipe, DeepScanPanelComponent],
  templateUrl: './classification-alert.html',
  styleUrl: './classification-alert.css',
})
export class ClassificationAlertComponent {
  readonly result = input.required<PredictResponse>();

  protected readonly isPhishing = computed(() => this.result().predictedLabel === 1);
  protected readonly trusted = computed(() => this.result().trustedDomain ?? null);
  protected readonly pageFlagged = computed(
    () => this.result().verdictSource === 'page_analysis',
  );

  // Deep scan (runs with every scan): how each check voted.
  protected readonly deepScan = computed(() => this.result().deepScan ?? null);
  protected readonly pageAnalysed = computed(() => this.deepScan()?.status === 'analyzed');
  protected readonly urlFlagged = computed(
    () => this.deepScan()?.flaggedBy.includes('url_model') ?? this.isPhishing(),
  );
  protected readonly urlCheckLabel = computed(() => {
    if (this.trusted()) return 'Known website';
    return this.urlFlagged() ? 'Looks like phishing' : 'Looks safe';
  });
  protected readonly pageVerdict = computed(() => this.deepScan()?.analysis?.verdict ?? null);
  protected readonly pageCheckLabel = computed(() => {
    const v = this.pageVerdict();
    if (!this.pageAnalysed() || !v) return "Couldn't load the page";
    return PAGE_VERDICT_LABELS[v];
  });
}
