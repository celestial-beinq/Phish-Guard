import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ClassificationAlertComponent } from '../../components/classification-alert/classification-alert';
import { FeatureBreakdownComponent } from '../../components/feature-breakdown/feature-breakdown';
import { ProbabilityGaugeComponent } from '../../components/probability-gauge/probability-gauge';
import { UrlAnatomyViewerComponent } from '../../components/url-anatomy-viewer/url-anatomy-viewer';
import { UrlInputFormComponent } from '../../components/url-input-form/url-input-form';
import { PredictResponse } from '../../core/models/prediction.model';
import { PhishingApiService } from '../../core/services/phishing-api.service';
import { ScanHistoryService } from '../../core/services/scan-history.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [
    CommonModule,
    UrlInputFormComponent,
    ClassificationAlertComponent,
    ProbabilityGaugeComponent,
    UrlAnatomyViewerComponent,
    FeatureBreakdownComponent,
    EmptyStateComponent,
  ],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class HomePageComponent implements OnInit {
  private readonly api = inject(PhishingApiService);
  private readonly history = inject(ScanHistoryService);
  private readonly route = inject(ActivatedRoute);

  protected readonly prefillUrl = signal<string>('');
  protected readonly isLoading = signal<boolean>(false);
  protected readonly apiError = signal<string | null>(null);
  protected readonly result = signal<PredictResponse | null>(null);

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
}
