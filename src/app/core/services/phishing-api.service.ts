import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  HealthResponse,
  ModelMetricsResponse,
  ModelParametersResponse,
} from '../models/model-metrics.model';
import { PredictRequest, PredictResponse, ScanResponse } from '../models/prediction.model';

/**
 * Tier 1 HTTP client service communicating with the Tier 2 Flask REST API (Section 3.5).
 */
@Injectable({ providedIn: 'root' })
export class PhishingApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl;

  /** Checks the site exists, then classifies it (or returns a not_found outcome). */
  predictUrl(url: string): Observable<ScanResponse> {
    const payload: PredictRequest = { url };
    return this.http.post<ScanResponse>(`${this.baseUrl}/predict`, payload);
  }

  /** URL model + page download + free page analysis; either one flagging it makes it Unsafe. */
  deepScanUrl(url: string): Observable<ScanResponse> {
    const payload: PredictRequest = { url };
    return this.http.post<ScanResponse>(`${this.baseUrl}/deep-scan`, payload);
  }

  /** URL model only, no network checks (used by the Spot the Phish quiz's made-up links). */
  classifyUrl(url: string): Observable<PredictResponse> {
    const payload: PredictRequest = { url };
    return this.http.post<PredictResponse>(`${this.baseUrl}/classify`, payload);
  }

  getHealth(): Observable<HealthResponse> {
    return this.http.get<HealthResponse>(`${this.baseUrl}/health`);
  }

  getModelMetrics(): Observable<ModelMetricsResponse> {
    return this.http.get<ModelMetricsResponse>(`${this.baseUrl}/model/metrics`);
  }

  getModelParameters(): Observable<ModelParametersResponse> {
    return this.http.get<ModelParametersResponse>(`${this.baseUrl}/model/parameters`);
  }
}
