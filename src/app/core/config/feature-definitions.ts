export type FeatureSymbol = 'x1' | 'x2' | 'x3' | 'x4' | 'x5' | 'x6' | 'x7' | 'x8' | 'x9';

export interface LexicalFeatureDefinition {
  symbol: FeatureSymbol;
  notation: string;
  key: string;
  name: string;
  definition: string;
  rationale: string;
  valueType: 'count' | 'binary';
}

/**
 * Decision threshold τ = 0.5 from Section 2.2.4 / Equation 2.10 and Section 3.7.1.
 */
export const DECISION_THRESHOLD = 0.5;

/**
 * Suspicious keyword set K defined in Section 3.6.3 (Equation 3.9 / Algorithm 3.2).
 */
export const SUSPICIOUS_KEYWORDS: readonly string[] = [
  'login',
  'verify',
  'secure',
  'account',
  'update',
  'bank',
  'signin',
  'confirm',
  'password',
];

/**
 * Representative URL-shortening service hosts S (Section 3.6.3 / Algorithm 3.2).
 */
export const SHORTENING_HOSTS: readonly string[] = [
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'rb.gy',
  'cutt.ly',
  'shorturl.at',
  'tiny.cc',
];

/**
 * Special character set A defined in Section 3.6.3 (Equation 3.9 / Algorithm 3.2).
 */
export const SPECIAL_CHARACTERS: readonly string[] = ['@', '?', '=', '%', '&'];

/**
 * Nine URL-based lexical features from Table 2.1 (pages 6-7).
 */
export const LEXICAL_FEATURE_DEFINITIONS: readonly LexicalFeatureDefinition[] = [
  {
    symbol: 'x1',
    notation: 'x₁',
    key: 'host_length',
    name: 'Domain length',
    definition: 'Number of characters in the domain (host), excluding the path',
    rationale: 'Phishing domains are often padded with brand names and extra words',
    valueType: 'count',
  },
  {
    symbol: 'x2',
    notation: 'x₂',
    key: 'dot_count',
    name: 'Number of dots',
    definition: 'Count of the character "." in the URL',
    rationale: 'Many dots usually indicate several subdomains',
    valueType: 'count',
  },
  {
    symbol: 'x3',
    notation: 'x₃',
    key: 'hyphen_count',
    name: 'Number of hyphens',
    definition: 'Count of the character "-" in the URL',
    rationale: 'Hyphens are used to build look-alike names such as secure-bank-login',
    valueType: 'count',
  },
  {
    symbol: 'x4',
    notation: 'x₄',
    key: 'subdomain_count',
    name: 'Number of subdomains',
    definition: 'Number of labels in the host name before the registered domain',
    rationale: 'Brand names are often placed in a subdomain of an unrelated domain',
    valueType: 'count',
  },
  {
    symbol: 'x5',
    notation: 'x₅',
    key: 'has_ip_in_host',
    name: 'IP address in host',
    definition: '1 if the host is a numeric IP address, otherwise 0',
    rationale: 'Genuine organisations rarely expose a raw IP address to users',
    valueType: 'binary',
  },
  {
    symbol: 'x6',
    notation: 'x₆',
    key: 'uses_https',
    name: 'Use of HTTPS',
    definition: '1 if the scheme is https, otherwise 0',
    rationale: 'Indicates an encrypted connection, though it does not prove the site is genuine',
    valueType: 'binary',
  },
  {
    symbol: 'x7',
    notation: 'x₇',
    key: 'suspicious_keyword_count',
    name: 'Suspicious keywords',
    definition: 'Number of words from fixed set K (login, verify, secure, account, update, bank, signin, confirm, password) in the URL',
    rationale: 'Such words are used to make the address look official',
    valueType: 'count',
  },
  {
    symbol: 'x8',
    notation: 'x₈',
    key: 'is_shortening_service',
    name: 'Shortening service',
    definition: '1 if the host belongs to a known URL-shortening service, otherwise 0',
    rationale: 'Shortened links hide the real destination',
    valueType: 'binary',
  },
  {
    symbol: 'x9',
    notation: 'x₉',
    key: 'special_char_count',
    name: 'Special characters',
    definition: 'Count of characters @, ?, =, % and & in the URL',
    rationale: 'Unusual symbols are used to confuse the reader or the browser',
    valueType: 'count',
  },
];
