export type QuizAnswer = 'safe' | 'phishing';

export interface QuizQuestion {
  id: string;
  url: string;
  answer: QuizAnswer;
  /** One-line verdict shown after answering. */
  headline: string;
  /** The clues a reader should have spotted. */
  clues: string[];
  /** Shown when the URL model alone disagrees with the answer, explaining why. */
  modelNote?: string;
}

/**
 * Phishing examples use made-up `.example` domains and an IP from a documentation-only range
 * (203.0.113.0/24), so none of them lead anywhere. Safe examples are real, well-known sites.
 * The links are displayed as text only, never as clickable links.
 */
export const QUIZ_QUESTIONS: readonly QuizQuestion[] = [
  {
    id: 'google',
    url: 'https://www.google.com/',
    answer: 'safe',
    headline: 'A short, familiar domain over HTTPS.',
    clues: ['The real domain is google.com, right before the first “/”', 'No extra words, hyphens or numbers bolted on'],
  },
  {
    id: 'bank-subdomains',
    url: 'http://secure-login.verify-account.mybank-update.example/signin',
    answer: 'phishing',
    headline: 'A pile of reassuring words hiding an unknown domain.',
    clues: [
      'Seven trigger words: secure, login, verify, account, update, bank, signin',
      'The real domain is mybank-update.example, not your bank',
      'Plain http://, so nothing you type is encrypted',
    ],
  },
  {
    id: 'github-login',
    url: 'https://github.com/login',
    answer: 'safe',
    headline: 'The real GitHub sign-in page.',
    clues: ['The domain is exactly github.com', '“login” in the path is normal on a real site’s own sign-in page'],
    modelNote:
      'The URL model only sees the characters, and the word “login” pushes its score up. That is why the full scanner also checks a list of well-known websites before trusting the model alone.',
  },
  {
    id: 'raw-ip',
    url: 'http://203.0.113.45/claim-reward?ref=77',
    answer: 'phishing',
    headline: 'A bare IP address instead of a name.',
    clues: [
      'Real organisations use a domain name, not a string of numbers',
      '“claim-reward” is classic bait',
      'No HTTPS',
    ],
  },
  {
    id: 'bbc',
    url: 'https://www.bbc.co.uk/news',
    answer: 'safe',
    headline: 'A well-known news site with a country domain.',
    clues: ['.co.uk is a normal UK domain ending, so the real domain is bbc.co.uk', 'A short, readable path'],
  },
  {
    id: 'free-data',
    url: 'https://free-data-bundle-claim-now.example/verify',
    answer: 'phishing',
    headline: 'Free data, act now: a too-good-to-be-true offer.',
    clues: [
      'Four hyphens stringing an offer together in the domain itself',
      '“verify” asks you to hand over details',
      'HTTPS only means the connection is encrypted, not that the site is honest',
    ],
  },
  {
    id: 'jumia',
    url: 'https://www.jumia.com.ng/',
    answer: 'safe',
    headline: 'A familiar Nigerian shopping site.',
    clues: ['.com.ng is the normal Nigerian ending, so the domain is jumia.com.ng', 'Nothing else added to the address'],
  },
  {
    id: 'domain-at-the-end',
    url: 'http://account-update.mybank.example.secure-portal-login.example/',
    answer: 'phishing',
    headline: 'The bank’s name is a decoy: the real domain is at the end.',
    clues: [
      'Read right to left: the domain is secure-portal-login.example',
      '“mybank.example” is just a subdomain the attacker chose',
      'Trigger words and no HTTPS',
    ],
  },
  {
    id: 'python-docs',
    url: 'https://docs.python.org/3/tutorial/',
    answer: 'safe',
    headline: 'A normal subdomain of a known site.',
    clues: ['“docs.” is a subdomain of python.org, which is the real domain', 'A plain, descriptive path'],
  },
  {
    id: 'unlock-account',
    url: 'http://mybank-alerts.example/unlock-account.php?id=556&token=zx9',
    answer: 'phishing',
    headline: 'An “unlock your account” link with a tracking token.',
    clues: [
      'Fear of a locked account is a pressure tactic',
      'The domain is mybank-alerts.example, not a bank',
      'Odd symbols (? & =) carrying an id and token, and no HTTPS',
    ],
  },
];
