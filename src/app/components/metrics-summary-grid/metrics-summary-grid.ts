import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { EvaluationMetrics } from '../../core/models/model-metrics.model';
import { PercentFormatPipe } from '../../shared/pipes/percent-format.pipe';

interface QualityMetric {
  label: string;
  value: number;
  formula: string;
  key?: boolean;
}

interface ErrorMetric {
  label: string;
  value: number;
  formula: string;
  caption: string;
  risk?: boolean;
}

/** Turns a rate into "≈ 1 in N <subject>" so error rates read as real-world impact. */
function oneIn(rate: number, subject: string): string {
  if (!rate || rate <= 0) return `No ${subject}`;
  return `≈ 1 in ${Math.max(1, Math.round(1 / rate))} ${subject}`;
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

  protected readonly quality = computed<QualityMetric[]>(() => {
    const m = this.metrics();
    return [
      { label: 'Accuracy', value: m.accuracy, formula: '(TP + TN) / Total', key: true },
      { label: 'Recall', value: m.recall, formula: 'TP / (TP + FN)', key: true },
      { label: 'Precision', value: m.precision, formula: 'TP / (TP + FP)' },
      { label: 'F1-Score', value: m.f1Score, formula: '2PR / (P + R)' },
      { label: 'Specificity', value: m.specificity, formula: 'TN / (TN + FP)' },
    ];
  });

  protected readonly errors = computed<ErrorMetric[]>(() => {
    const m = this.metrics();
    return [
      {
        label: 'False Positive Rate',
        value: m.falsePositiveRate,
        formula: 'FP / (FP + TN)',
        caption: oneIn(m.falsePositiveRate, 'legitimate sites wrongly flagged'),
      },
      {
        label: 'False Negative Rate',
        value: m.falseNegativeRate,
        formula: 'FN / (FN + TP)',
        caption: oneIn(m.falseNegativeRate, 'phishing sites missed'),
        risk: true,
      },
    ];
  });
}
