import { IpGeoLocation, LexicalFeatureItem, PredictionClass } from './prediction.model';

export interface ScanHistoryEntry {
  id: string;
  url: string;
  normalizedUrl: string;
  predictedClass: PredictionClass;
  predictedLabel: 0 | 1;
  probability: number;
  message: string;
  checkedAt: string;
  host?: string;
  ip?: string | null;
  geo?: IpGeoLocation | null;
  features: LexicalFeatureItem[];
}
