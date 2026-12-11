import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ConfusionMatrixCardComponent } from '../../components/confusion-matrix-card/confusion-matrix-card';
import { CostCurveChartComponent } from '../../components/cost-curve-chart/cost-curve-chart';
import { MetricsSummaryGridComponent } from '../../components/metrics-summary-grid/metrics-summary-grid';
import { WeightsTableComponent } from '../../components/weights-table/weights-table';
import {
  DECISION_THRESHOLD,
  LEXICAL_FEATURE_DEFINITIONS,
  SHORTENING_HOSTS,
  SPECIAL_CHARACTERS,
  SUSPICIOUS_KEYWORDS,
} from '../../core/config/feature-definitions';
import {
  ModelMetricsResponse,
  ModelParametersResponse,
} from '../../core/models/model-metrics.model';
import { PhishingApiService } from '../../core/services/phishing-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state';

@Component({
  selector: 'app-how-it-works-page',
  standalone: true,
  imports: [
    CommonModule,
    MetricsSummaryGridComponent,
    ConfusionMatrixCardComponent,
    CostCurveChartComponent,
    WeightsTableComponent,
    EmptyStateComponent,
  ],
  templateUrl: './how-it-works.html',
  styleUrl: './how-it-works.css',
})
export class HowItWorksPageComponent implements OnInit {
  private readonly api = inject(PhishingApiService);

  protected readonly features = LEXICAL_FEATURE_DEFINITIONS;
  protected readonly keywords = SUSPICIOUS_KEYWORDS;
  protected readonly shorteningHosts = SHORTENING_HOSTS;
  protected readonly specialChars = SPECIAL_CHARACTERS;
  protected readonly threshold = DECISION_THRESHOLD;

  protected readonly evalLoading = signal(true);
  protected readonly evalError = signal<string | null>(null);
  protected readonly evaluation = signal<{
    metrics: ModelMetricsResponse;
    parameters: ModelParametersResponse;
  } | null>(null);

  ngOnInit(): void {
    this.loadEvaluation();
  }

  protected loadEvaluation(): void {
    this.evalLoading.set(true);
    this.evalError.set(null);
    forkJoin({
      metrics: this.api.getModelMetrics(),
      parameters: this.api.getModelParameters(),
    }).subscribe({
      next: (result) => {
        this.evaluation.set(result);
        this.evalLoading.set(false);
      },
      error: (err: Error) => {
        this.evalError.set(err.message);
        this.evalLoading.set(false);
      },
    });
  }
}
