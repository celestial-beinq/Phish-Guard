import { FeatureSymbol } from '../config/feature-definitions';

export type PredictionClass = 'Phishing' | 'Legitimate';

export interface PredictRequest {
  url: string;
}

export interface LexicalFeatureItem {
  symbol: FeatureSymbol;
  key: string;
  name: string;
  rawValue: number;
  standardizedValue: number;
  weight: number;
  contribution: number;
}

export interface ParsedUrlAnatomy {
  scheme: string;
  host: string;
  subdomains: string[];
  domain: string;
  tld: string;
  path: string;
  query: string;
  fragment: string;
  isIpAddress: boolean;
}

export interface PredictResponse {
  url: string;
  normalizedUrl: string;
  predictedClass: PredictionClass;
  predictedLabel: 0 | 1;
  probability: number;
  linearScore: number;
  threshold: number;
  message: string;
  cautionNote: string;
  anatomy: ParsedUrlAnatomy;
  features: LexicalFeatureItem[];
  matchedKeywords: string[];
  responseTimeMs: number;
  checkedAt: string;
}

export interface ApiErrorResponse {
  error: string;
  code?: string;
  details?: string;
}
