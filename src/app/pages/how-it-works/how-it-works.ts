import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ArchitectureDiagramComponent } from '../../components/architecture-diagram/architecture-diagram';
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
import { ApiError } from '../../core/interceptors/api-error.interceptor';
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
    RouterLink,
    ArchitectureDiagramComponent,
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

  private readonly allSections = [
    { id: 'pipeline', label: 'Pipeline' },
    { id: 'architecture', label: 'Architecture' },
    { id: 'features', label: 'Features' },
    { id: 'model', label: 'Model' },
    { id: 'limits', label: 'Limits' },
    { id: 'performance', label: 'Performance' },
  ];

  /** The Performance entry is dropped when the API has the model endpoints turned off. */
  protected readonly sections = computed(() =>
    this.performanceHidden()
      ? this.allSections.filter((s) => s.id !== 'performance')
      : this.allSections,
  );

  /** The scan pipeline, in the order the API runs it. */
  protected readonly pipeline = [
    {
      icon: 'bi-input-cursor-text',
      title: 'Validate the URL',
      copy: 'Rejects empty or malformed input and parses scheme, subdomains, domain, path and query (RFC 3986).',
      tag: 'Browser + server',
      model: false,
    },
    {
      icon: 'bi-globe2',
      title: 'Check it exists',
      copy: 'A DNS lookup and a headers-only connection check. Nothing is downloaded, and none of it feeds the model.',
      tag: 'Not a model input',
      model: false,
    },
    {
      icon: 'bi-cpu',
      title: 'Run the URL model',
      copy: 'Extracts the 9 lexical features, standardises them and computes the phishing probability.',
      tag: 'Machine learning',
      model: true,
    },
    {
      icon: 'bi-patch-check',
      title: 'Known-site check',
      copy: 'Sites in the Tranco top 50,000 are reported safe, except hosts where anyone can publish pages (site builders, file sharing, shorteners).',
      tag: 'Overrides false alarms',
      model: false,
    },
    {
      icon: 'bi-file-earmark-code',
      title: 'Deep scan',
      copy: 'Only on request: downloads the HTML (scripts never run) and applies transparent rules. If either check flags the link, it is unsafe.',
      tag: 'Optional',
      model: false,
    },
  ];

  protected readonly limits = [
    {
      icon: 'bi-type',
      title: 'The model reads only the URL',
      copy: 'It never sees page content, emails, files or network traffic, and uses no WHOIS or blacklist lookups. The page is only downloaded if you run a deep scan.',
    },
    {
      icon: 'bi-slash-lg',
      title: 'A straight-line boundary',
      copy: 'Logistic regression separates the classes with the hyperplane wᵀx′ + b = 0, so it cannot learn complex interactions between features.',
    },
    {
      icon: 'bi-shield-exclamation',
      title: 'A prediction, not a guarantee',
      copy: 'A link reported as legitimate can still be compromised. PhishGuard complements browser and email protection; it does not replace them.',
    },
  ];

  protected readonly evalLoading = signal(true);
  protected readonly evalError = signal<string | null>(null);
  /** True when the API answers 404: the model endpoints are disabled (PHISHGUARD_EXPOSE_MODEL_INFO). */
  protected readonly performanceHidden = signal(false);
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
        if (err instanceof ApiError && err.status === 404) {
          this.performanceHidden.set(true);
        } else {
          this.evalError.set(err.message);
        }
        this.evalLoading.set(false);
      },
    });
  }
}
