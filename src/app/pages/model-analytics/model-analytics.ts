import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ConfusionMatrixCardComponent } from '../../components/confusion-matrix-card/confusion-matrix-card';
import { CostCurveChartComponent } from '../../components/cost-curve-chart/cost-curve-chart';
import { MetricsSummaryGridComponent } from '../../components/metrics-summary-grid/metrics-summary-grid';
import { WeightsTableComponent } from '../../components/weights-table/weights-table';
import {
  ModelMetricsResponse,
  ModelParametersResponse,
} from '../../core/models/model-metrics.model';
import { PhishingApiService } from '../../core/services/phishing-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state';
import { PercentFormatPipe } from '../../shared/pipes/percent-format.pipe';

@Component({
  selector: 'app-model-analytics-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MetricsSummaryGridComponent,
    ConfusionMatrixCardComponent,
    CostCurveChartComponent,
    WeightsTableComponent,
    EmptyStateComponent,
    PercentFormatPipe,
  ],
  templateUrl: './model-analytics.html',
  styleUrl: './model-analytics.css',
})
export class ModelAnalyticsPageComponent implements OnInit {
  private readonly api = inject(PhishingApiService);

  protected readonly isLoading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly metrics = signal<ModelMetricsResponse | null>(null);
  protected readonly parameters = signal<ModelParametersResponse | null>(null);

  ngOnInit(): void {
    this.loadEvaluationData();
  }

  protected loadEvaluationData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      metrics: this.api.getModelMetrics(),
      parameters: this.api.getModelParameters(),
    }).subscribe({
      next: ({ metrics, parameters }) => {
        this.metrics.set(metrics);
        this.parameters.set(parameters);
        this.isLoading.set(false);
      },
      error: (err: Error) => {
        this.errorMessage.set(err.message);
        this.isLoading.set(false);
      },
    });
  }
}
