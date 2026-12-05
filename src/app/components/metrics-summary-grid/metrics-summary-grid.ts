import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { EvaluationMetrics } from '../../core/models/model-metrics.model';
import { PercentFormatPipe } from '../../shared/pipes/percent-format.pipe';

interface MetricCardItem {
  label: string;
  value: number;
  formula: string;
  highlight?: 'primary' | 'warning';
}

@Component({
  selector: 'app-metrics-summary-grid',
  standalone: true,
  imports: [CommonModule, PercentFormatPipe],
  templateUrl: './metrics-summary-grid.html',
  styleUrl: './metrics-summary-grid.css',
})
export class MetricsSummaryGridComponent {
  readonly metrics = input.required<EvaluationMetrics>();

  protected readonly cards = computed<MetricCardItem[]>(() => {
    const m = this.metrics();
    return [
      { label: 'Accuracy', value: m.accuracy, formula: '(TP + TN) / Total', highlight: 'primary' },
      { label: 'Precision', value: m.precision, formula: 'TP / (TP + FP)' },
      {
        label: 'Recall (Sensitivity)',
        value: m.recall,
        formula: 'TP / (TP + FN)',
        highlight: 'primary',
      },
      { label: 'F1-Score', value: m.f1Score, formula: '2 * (P * R) / (P + R)' },
      { label: 'Specificity', value: m.specificity, formula: 'TN / (TN + FP)' },
      { label: 'False Positive Rate', value: m.falsePositiveRate, formula: 'FP / (FP + TN)' },
      {
        label: 'False Negative Rate',
        value: m.falseNegativeRate,
        formula: 'FN / (FN + TP)',
        highlight: 'warning',
      },
    ];
  });
}
