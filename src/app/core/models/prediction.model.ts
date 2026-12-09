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

export interface IpGeoLocation {
  country: string;
  countryCode: string;
  city: string | null;
  lat: number;
  lon: number;
}

export interface HostNetworkInfo {
  host: string;
  ip: string | null;
  resolved: boolean;
  /** Country-level location of the IP (ip-api.com), null when private/unknown. */
  geo?: IpGeoLocation | null;
}

/** Result of the pre-classification "does this website exist?" check. */
export interface SiteCheckInfo {
  exists: boolean;
  reason: 'reachable' | 'dns_failed' | 'non_public_address' | 'unreachable';
  message: string;
  httpStatus: number | null;
}

export interface PredictResponse {
  outcome: 'classified';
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
  /** DNS lookup of the host (informational only, not a model input). */
  network?: HostNetworkInfo;
  siteCheck?: SiteCheckInfo;
  features: LexicalFeatureItem[];
  matchedKeywords: string[];
  responseTimeMs: number;
  checkedAt: string;
}

/** Returned instead of a verdict when the website does not exist or is unreachable. */
export interface NotFoundResponse {
  outcome: 'not_found';
  url: string;
  normalizedUrl: string;
  host: string;
  message: string;
  siteCheck: SiteCheckInfo;
  network?: HostNetworkInfo;
  responseTimeMs: number;
  checkedAt: string;
}

export type ScanResponse = PredictResponse | NotFoundResponse;

export interface ApiErrorResponse {
  error: string;
  code?: string;
  details?: string;
}
