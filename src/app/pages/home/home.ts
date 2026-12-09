import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, computed, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ClassificationAlertComponent } from '../../components/classification-alert/classification-alert';
import { FeatureBreakdownComponent } from '../../components/feature-breakdown/feature-breakdown';
import { IpWorldMapComponent, MapScanNode } from '../../components/ip-world-map/ip-world-map';
import { ProbabilityGaugeComponent } from '../../components/probability-gauge/probability-gauge';
import { UrlAnatomyViewerComponent } from '../../components/url-anatomy-viewer/url-anatomy-viewer';
import { UrlInputFormComponent } from '../../components/url-input-form/url-input-form';
import {
  LEXICAL_FEATURE_DEFINITIONS,
  LexicalFeatureDefinition,
} from '../../core/config/feature-definitions';
import { PredictResponse } from '../../core/models/prediction.model';
import { PhishingApiService } from '../../core/services/phishing-api.service';
import { ScanHistoryService } from '../../core/services/scan-history.service';
import { validateWebsiteUrl } from '../../core/utils/url-validator.util';

type FeatureCategory = 'all' | 'structural' | 'protocol' | 'content';

interface WorkflowStep {
  number: string;
  title: string;
  description: string;
  icon: string;
}

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    UrlInputFormComponent,
    ClassificationAlertComponent,
    ProbabilityGaugeComponent,
    UrlAnatomyViewerComponent,
    FeatureBreakdownComponent,
    IpWorldMapComponent,
  ],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class HomePageComponent implements OnInit {
  private readonly api = inject(PhishingApiService);
  protected readonly history = inject(ScanHistoryService);
  private readonly route = inject(ActivatedRoute);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly prefillUrl = signal<string>('');
  protected readonly isLoading = signal<boolean>(false);
  protected readonly apiError = signal<string | null>(null);
  protected readonly result = signal<PredictResponse | null>(null);

  protected readonly featureFilter = signal<FeatureCategory>('all');

  protected readonly bottomUrl = signal<string>('');
  protected readonly bottomError = signal<string | null>(null);

  protected readonly workflowSteps: readonly WorkflowStep[] = [
    {
      number: '01',
      title: 'Validate & Parse URL',
      description:
        'Rejects empty or malformed input and separates scheme, subdomains, domain, TLD, path, and query string per RFC 3986.',
      icon: 'bi-link-45deg',
    },
    {
      number: '02',
      title: 'Extract 9 Lexical Signals',
      description:
        'Computes URL length, dots, hyphens, subdomains, IPv4 host, HTTPS, suspicious keywords, shorteners, and special characters.',
      icon: 'bi-sliders',
    },
    {
      number: '03',
      title: 'Standardize Against Training Scale',
      description:
        'Applies z-score standardization (x − μ) / σ using the training-set mean and standard deviation saved by Algorithm 3.3.',
      icon: 'bi-calculator',
    },
    {
      number: '04',
      title: 'Sigmoid Classification & Alert',
      description:
        'Evaluates ŷ = σ(wᵀx′ + b) against threshold τ = 0.5 to trigger a Phishing Warning or an advisory Legitimate notice.',
      icon: 'bi-shield-check',
    },
  ];

  /** Most recent scans plotted on the network map. */
  protected readonly mapNodes = computed<MapScanNode[]>(() =>
    this.history
      .entries()
      .slice(0, 8)
      .map((entry) => ({
        id: entry.id,
        host: entry.host ?? this.hostOf(entry.normalizedUrl),
        ip: entry.ip ?? null,
        phishing: entry.predictedLabel === 1,
        country: entry.geo?.country ?? null,
        countryCode: entry.geo?.countryCode ?? null,
        lat: entry.geo?.lat ?? null,
        lon: entry.geo?.lon ?? null,
      })),
  );

  protected readonly filteredFeatures = computed<readonly LexicalFeatureDefinition[]>(() => {
    const filter = this.featureFilter();
    if (filter === 'all') {
      return LEXICAL_FEATURE_DEFINITIONS;
    }
    if (filter === 'structural') {
      return LEXICAL_FEATURE_DEFINITIONS.filter((f) =>
        ['x1', 'x2', 'x3', 'x4'].includes(f.symbol),
      );
    }
    if (filter === 'protocol') {
      return LEXICAL_FEATURE_DEFINITIONS.filter((f) => ['x5', 'x6', 'x8'].includes(f.symbol));
    }
    return LEXICAL_FEATURE_DEFINITIONS.filter((f) => ['x7', 'x9'].includes(f.symbol));
  });

  ngOnInit(): void {
    const queryUrl = this.route.snapshot.queryParamMap.get('url');
    if (queryUrl) {
      this.prefillUrl.set(queryUrl);
    }
  }

  protected handleUrlSubmitted(url: string): void {
    this.isLoading.set(true);
    this.apiError.set(null);

    this.api.predictUrl(url).subscribe({
      next: (response) => {
        this.result.set(response);
        this.history.recordPrediction(response);
        this.isLoading.set(false);
      },
      error: (err: Error) => {
        this.apiError.set(err.message);
        this.isLoading.set(false);
      },
    });
  }

  protected handleCleared(): void {
    this.apiError.set(null);
    this.result.set(null);
  }

  protected setFeatureFilter(category: FeatureCategory): void {
    this.featureFilter.set(category);
  }

  private hostOf(url: string): string {
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  }

  protected submitBottomScan(): void {
    const check = validateWebsiteUrl(this.bottomUrl());
    if (!check.valid) {
      this.bottomError.set(check.errorMessage ?? 'Please enter a valid URL.');
      return;
    }
    this.bottomError.set(null);
    const cleaned = this.bottomUrl().trim();
    this.prefillUrl.set(cleaned);
    this.handleUrlSubmitted(cleaned);

    if (isPlatformBrowser(this.platformId)) {
      setTimeout(() => {
        document.getElementById('scanResultSection')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 120);
    }
  }
}
