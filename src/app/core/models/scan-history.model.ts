import { IpGeoLocation, LexicalFeatureItem, PredictionClass } from './prediction.model';

export interface ScanHistoryEntry {
  id: string;
  url: string;
  normalizedUrl: string;
  /** 'not_found' entries have no verdict (label and probability are null). */
  outcome?: 'classified' | 'not_found';
  predictedClass: PredictionClass | 'Not Found';
  predictedLabel: 0 | 1 | null;
  probability: number | null;
  message: string;
  checkedAt: string;
  host?: string;
  ip?: string | null;
  geo?: IpGeoLocation | null;
  features: LexicalFeatureItem[];
  /** True once the page itself was analysed by the AI deep scan. */
  deepScanned?: boolean;
}
