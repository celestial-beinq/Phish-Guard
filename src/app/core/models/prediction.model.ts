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

/** Set when the domain is on the known-websites (Tranco top sites) list. */
export interface TrustedDomainInfo {
  domain: string;
  rank: number;
  source: string;
}

export interface DeepScanForm {
  action: string;
  actionHost: string;
  method: string;
  hasPassword: boolean;
  sensitiveFields: string[];
  /** True when the form sends data to a different domain than the page. */
  external: boolean;
}

export interface DeepScanPage {
  requestedUrl: string;
  finalUrl: string;
  redirects: string[];
  httpStatus: number | null;
  certificateValid: boolean | null;
  truncated: boolean;
  title?: string;
  textLength?: number;
  forms?: DeepScanForm[];
  hasPasswordField?: boolean;
  linkCount?: number;
  externalLinkHosts?: string[];
  iframeCount?: number;
  scriptCount?: number;
  metaRefresh?: string | null;
}

export interface DeepScanAnalysis {
  verdict: 'phishing' | 'suspicious' | 'legitimate' | 'inconclusive';
  riskScore: number | null;
  impersonatedBrand: string | null;
  reasons: string[];
  summary: string;
  /** Name of the free, rules-based analysis engine. */
  engine: string;
}

/** Result of the opt-in deep scan (page download + free rules-based analysis). */
export interface DeepScanInfo {
  status: 'analyzed' | 'page_unavailable';
  message: string;
  page: DeepScanPage;
  analysis: DeepScanAnalysis | null;
  flaggedBy: ('url_model' | 'page_analysis')[];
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
  /** 'trusted_domain' when the verdict comes from the known-websites list, not the model. */
  verdictSource?: 'model' | 'trusted_domain' | 'page_analysis';
  trustedDomain?: TrustedDomainInfo | null;
  /** The model's own verdict, kept for reference when the known-websites list overrides it. */
  modelPredictedClass?: PredictionClass;
  /** Present only on /deep-scan responses. */
  deepScan?: DeepScanInfo;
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
