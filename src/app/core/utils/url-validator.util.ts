import { ParsedUrlAnatomy } from '../models/prediction.model';

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  errorMessage?: string;
}

const IPV4_REGEX =
  /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

/**
 * Client-side pre-validation matching FR2 and FR7 before sending a request to Flask.
 * Server-side validation remains authoritative in Tier 2.
 */
export function validateWebsiteUrl(rawInput: string): UrlValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      errorMessage: 'Please enter a website URL before submitting.',
    };
  }

  if (/\s/.test(trimmed)) {
    return {
      valid: false,
      errorMessage: 'URLs cannot contain spaces. Please check the address and try again.',
    };
  }

  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)
    ? trimmed
    : `http://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        valid: false,
        errorMessage: 'Only http:// and https:// website URLs are supported.',
      };
    }

    const host = parsed.hostname.toLowerCase();
    if (!host || (!IPV4_REGEX.test(host) && !host.includes('.'))) {
      return {
        valid: false,
        errorMessage: 'Enter a valid domain name (e.g. https://example.com) or IPv4 host.',
      };
    }

    return {
      valid: true,
      normalizedUrl: trimmed.toLowerCase(),
    };
  } catch {
    return {
      valid: false,
      errorMessage: 'The entered text is not a well-formed URL.',
    };
  }
}

/**
 * Parses URL components for client-side preview matching Figure 2.1 (RFC 3986).
 */
export function parseUrlAnatomyPreview(rawInput: string): ParsedUrlAnatomy | null {
  const validation = validateWebsiteUrl(rawInput);
  if (!validation.valid) {
    return null;
  }

  const trimmed = rawInput.trim();
  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)
    ? trimmed
    : `http://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.toLowerCase();
    const isIpAddress = IPV4_REGEX.test(host);
    const labels = host.split('.').filter(Boolean);

    let subdomains: string[] = [];
    let domain = host;
    let tld = '';

    if (!isIpAddress && labels.length >= 2) {
      tld = labels[labels.length - 1];
      domain = labels[labels.length - 2];
      subdomains = labels.slice(0, labels.length - 2);
    }

    return {
      scheme: parsed.protocol.replace(':', '').toLowerCase(),
      host,
      subdomains,
      domain,
      tld,
      path: parsed.pathname || '/',
      query: parsed.search ? parsed.search.slice(1) : '',
      fragment: parsed.hash ? parsed.hash.slice(1) : '',
      isIpAddress,
    };
  } catch {
    return null;
  }
}
