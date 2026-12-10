import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  inject,
  Injector,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, map, timer } from 'rxjs';
import { ClassificationAlertComponent } from '../../components/classification-alert/classification-alert';
import { FeatureBreakdownComponent } from '../../components/feature-breakdown/feature-breakdown';
import { IpWorldMapComponent, MapScanNode } from '../../components/ip-world-map/ip-world-map';
import { ScanTickerComponent } from '../../components/scan-ticker/scan-ticker';
import { CheckAnywhereComponent } from '../../components/check-anywhere/check-anywhere';
import { UseCasesComponent } from '../../components/use-cases/use-cases';
import { DeepScanPanelComponent } from '../../components/deep-scan-panel/deep-scan-panel';
import { FinalCtaComponent } from '../../components/final-cta/final-cta';
import { ProbabilityGaugeComponent } from '../../components/probability-gauge/probability-gauge';
import { UrlAnatomyViewerComponent } from '../../components/url-anatomy-viewer/url-anatomy-viewer';
import { UrlInputFormComponent } from '../../components/url-input-form/url-input-form';
import {
  LEXICAL_FEATURE_DEFINITIONS,
  LexicalFeatureDefinition,
} from '../../core/config/feature-definitions';
import { NotFoundResponse, PredictResponse } from '../../core/models/prediction.model';
import { PhishingApiService } from '../../core/services/phishing-api.service';
import { ScanHistoryService } from '../../core/services/scan-history.service';

const MIN_LOADING_MS = 500;

type FeatureCategory = 'all' | 'structural' | 'protocol' | 'content';

interface WorkflowStep {
  number: string;
  title: string;
  description: string;
  icon: string;
  /** What this stage hands to the next one. */
  output: string;
}

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [
    DeepScanPanelComponent,
    CheckAnywhereComponent,
    CommonModule,
    FormsModule,
    RouterLink,
    UrlInputFormComponent,
    ClassificationAlertComponent,
    ProbabilityGaugeComponent,
    UrlAnatomyViewerComponent,
    FeatureBreakdownComponent,
    IpWorldMapComponent,
    ScanTickerComponent,
    UseCasesComponent,
    FinalCtaComponent,
  ],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class HomePageComponent implements OnInit {
  private readonly api = inject(PhishingApiService);
  protected readonly history = inject(ScanHistoryService);
  private readonly route = inject(ActivatedRoute);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  /** Phrases cycled by the hero typewriter, each paired with the threat word before it. */
  private readonly typedPhrases = [
    'steals your password.',
    'fakes your bank.',
    'hijacks your login.',
    'fools your team.',
  ] as const;
  private readonly leadWords = ['scam', 'phish', 'fake link', 'fraud'] as const;
  protected readonly typedText = signal<string>(this.typedPhrases[0]);
  /** Swaps with a slide-in each time a new phrase starts typing. */
  protected readonly leadWord = signal<string>(this.leadWords[0]);

  protected readonly prefillUrl = signal<string>('');
  protected readonly isLoading = signal<boolean>(false);
  protected readonly apiError = signal<string | null>(null);
  protected readonly deepScanLoading = signal<boolean>(false);
  protected readonly deepScanError = signal<string | null>(null);
  protected readonly result = signal<PredictResponse | null>(null);
  protected readonly notFound = signal<NotFoundResponse | null>(null);

  protected readonly featureFilter = signal<FeatureCategory>('all');


  protected readonly workflowSteps: readonly WorkflowStep[] = [
    {
      number: '01',
      title: 'Validate & parse',
      description:
        'Rejects empty or malformed input and separates scheme, subdomains, domain, TLD, path, and query string per RFC 3986.',
      icon: 'bi-link-45deg',
      output: 'Parsed URL',
    },
    {
      number: '02',
      title: 'Extract 9 lexical signals',
      description:
        'Computes domain length, dots, hyphens, subdomains, IPv4 host, HTTPS, suspicious keywords, shorteners, and special characters.',
      icon: 'bi-sliders',
      output: 'x ∈ ℝ⁹',
    },
    {
      number: '03',
      title: 'Standardize features',
      description:
        'Applies z-score standardization (x − μ) / σ using the training-set mean and standard deviation saved by Algorithm 3.3.',
      icon: 'bi-calculator',
      output: 'x′ (z-scores)',
    },
    {
      number: '04',
      title: 'Classify & alert',
      description:
        'Evaluates ŷ = σ(wᵀx′ + b) against threshold τ = 0.5 to trigger a Phishing Warning or an advisory Legitimate notice.',
      icon: 'bi-shield-check',
      output: 'Safe / Unsafe',
    },
  ];

  /** Most recent scans plotted on the network map. */
  protected readonly mapNodes = computed<MapScanNode[]>(() =>
    this.history
      .entries()
      .filter((entry) => entry.outcome !== 'not_found')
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
    this.startTypewriter();
    const queryUrl = this.route.snapshot.queryParamMap.get('url');
    if (queryUrl) {
      this.prefillUrl.set(queryUrl);
    }
  }

  /** Types each phrase, pauses, deletes it, then moves to the next. */
  private startTypewriter(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const TYPE_MS = 65;
    const DELETE_MS = 35;
    const HOLD_MS = 1800;
    const GAP_MS = 350;

    let phrase = 0;
    let chars = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;

    this.typedText.set('');

    const tick = () => {
      const target = this.typedPhrases[phrase];
      let delay: number;

      if (!deleting) {
        chars++;
        this.typedText.set(target.slice(0, chars));
        if (chars === target.length) {
          deleting = true;
          delay = HOLD_MS;
        } else {
          delay = TYPE_MS;
        }
      } else {
        chars--;
        this.typedText.set(target.slice(0, chars));
        if (chars === 0) {
          deleting = false;
          phrase = (phrase + 1) % this.typedPhrases.length;
          this.leadWord.set(this.leadWords[phrase]);
          delay = GAP_MS;
        } else {
          delay = DELETE_MS;
        }
      }
      timer = setTimeout(tick, delay);
    };

    timer = setTimeout(tick, 500);
    this.destroyRef.onDestroy(() => clearTimeout(timer));
  }

  protected handleUrlSubmitted(url: string): void {
    this.isLoading.set(true);
    this.apiError.set(null);
    this.deepScanError.set(null);

    // Keep the loading state visible briefly even when the API answers instantly.
    forkJoin([this.api.predictUrl(url), timer(MIN_LOADING_MS)])
      .pipe(map(([response]) => response))
      .subscribe({
        next: (response) => {
          if (response.outcome === 'not_found') {
            this.result.set(null);
            this.notFound.set(response);
          } else {
            this.notFound.set(null);
            this.result.set(response);
          }
          this.history.recordPrediction(response);
          this.isLoading.set(false);
          this.scrollToResultAfterRender();
        },
        error: (err: Error) => {
          this.apiError.set(err.message);
          this.isLoading.set(false);
        },
      });
  }

  /** Opt-in: downloads the page and checks it for phishing signs; may turn the verdict to Unsafe. */
  protected runDeepScan(): void {
    const current = this.result();
    if (!current || this.deepScanLoading()) return;
    this.deepScanLoading.set(true);
    this.deepScanError.set(null);

    this.api.deepScanUrl(current.url).subscribe({
      next: (response) => {
        if (response.outcome === 'not_found') {
          this.result.set(null);
          this.notFound.set(response);
        } else {
          this.result.set(response);
        }
        this.history.recordDeepScan(response);
        this.deepScanLoading.set(false);
      },
      error: (err: Error) => {
        this.deepScanError.set(err.message);
        this.deepScanLoading.set(false);
      },
    });
  }

  /** Scrolls once the result section has actually been rendered. */
  private scrollToResultAfterRender(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    afterNextRender(
      () => {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        document.getElementById('scanResultSection')?.scrollIntoView({
          behavior: reduceMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      },
      { injector: this.injector },
    );
  }

  protected handleCleared(): void {
    this.apiError.set(null);
    this.deepScanError.set(null);
    this.result.set(null);
    this.notFound.set(null);
  }

  /** Scrolls to the hero scanner and focuses it (used by the CTA and the not-found card). */
  protected scrollToScanner(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const input = document.getElementById('urlInput') as HTMLInputElement | null;
    input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    input?.focus({ preventScroll: true });
    input?.select();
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

}
