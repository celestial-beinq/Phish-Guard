import { Component, computed, ElementRef, inject, signal, viewChildren } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';

interface UseCasePoint {
  title: string;
  body: string;
}

interface UseCase {
  id: string;
  tab: string;
  lead: string;
  intro: string;
  scenario: {
    channel: string;
    icon: string;
    message: string;
    link: string;
    /** The warning signs PhishGuard would surface for this example link. */
    signs: string;
  };
  points: readonly UseCasePoint[];
}

/** All example links use made-up domains; they are illustrations, not real sites. */
const USE_CASES: readonly UseCase[] = [
  {
    id: 'individuals',
    tab: 'For Individuals',
    lead: 'Everyday users',
    intro:
      'can check any link from an email, SMS or social post before clicking, and get a clear Safe or Unsafe answer in seconds.',
    scenario: {
      channel: 'SMS',
      icon: 'bi-chat-dots-fill',
      message: 'Your parcel is on hold. Pay the redelivery fee within 24 hours:',
      link: 'http://parcel-redelivery-fee.example/pay?id=8821',
      signs: 'an urgent fee demand, a domain that is not the courier’s, and no HTTPS',
    },
    points: [
      {
        title: 'Check before you click',
        body: 'Paste a link from an email, text or chat and get a Safe or Unsafe verdict before you ever open the page.',
      },
      {
        title: 'See why it looks risky',
        body: 'Suspicious words like "verify" or "login", raw IP addresses and stacked subdomains are pointed out, so you learn the signs.',
      },
      {
        title: 'Know if it even exists',
        body: 'Fake or dead addresses are reported as "Website not found" instead of being guessed at.',
      },
      {
        title: 'Private by design',
        body: 'The quick check never downloads the page, and your scan history stays in your own browser.',
      },
    ],
  },
  {
    id: 'students',
    tab: 'For Students & Staff',
    lead: 'Schools and universities',
    intro:
      'are a favourite phishing target. Students and staff can verify portal, email and payment links before signing in.',
    scenario: {
      channel: 'Email',
      icon: 'bi-envelope-fill',
      message: 'Your student portal password expires today. Sign in to keep access:',
      link: 'http://portal-login.verify-account.example/signin',
      signs: 'a password-expiry scare, "login" and "verify" in a look-alike domain, and no HTTPS',
    },
    points: [
      {
        title: 'Spot fake portal logins',
        body: 'Look-alike learning portal and webmail sign-in pages are flagged before anyone types a password.',
      },
      {
        title: 'Verify fee and scholarship links',
        body: 'Check payment and "you have been awarded" links before sending money or personal details.',
      },
      {
        title: 'Learn the warning signs',
        body: 'Each result breaks the URL into its parts and shows which features raised the risk, a quick security lesson every time.',
      },
      {
        title: 'Keep a record',
        body: 'Scan history keeps the link, verdict and time, handy when reporting a suspicious message to IT.',
      },
    ],
  },
  {
    id: 'business',
    tab: 'For Small Businesses',
    lead: 'Small teams',
    intro:
      'can vet invoice, supplier and payment links without buying or installing security software.',
    scenario: {
      channel: 'WhatsApp',
      icon: 'bi-whatsapp',
      message: 'Hi, the updated invoice is ready. Please confirm payment here:',
      link: 'http://secure-invoice-payment.example/confirm?ref=INV-2290',
      signs: 'a payment request over chat, "secure" and "confirm" wording, and an unknown domain',
    },
    points: [
      {
        title: 'Protect payments',
        body: 'Check invoice and "update your bank details" links before anyone approves a transfer.',
      },
      {
        title: 'Build team awareness',
        body: 'Share the Safe or Unsafe result and the reasons behind it, so everyone learns what to watch for.',
      },
      {
        title: 'No setup required',
        body: 'It runs in the browser: paste a link and get an answer, with nothing to install on staff machines.',
      },
      {
        title: 'Simple audit trail',
        body: 'Every check is logged with its verdict and time, so you can see what was reviewed and when.',
      },
    ],
  },
  {
    id: 'security',
    tab: 'For IT & Security',
    lead: 'IT and security teams',
    intro:
      'can triage reported links quickly with an explainable model and network context they can verify.',
    scenario: {
      channel: 'Reported link',
      icon: 'bi-flag-fill',
      message: 'Forwarded by a user: "Is this Microsoft login page real?"',
      link: 'http://login-microsoftonline.account-check.example/oauth',
      signs: 'a brand name buried in a subdomain, "login" and "account" keywords, and no HTTPS',
    },
    points: [
      {
        title: 'Transparent model',
        body: 'Logistic regression with visible weights and evaluation metrics: you can see exactly why a link was flagged.',
      },
      {
        title: 'Fast triage',
        body: 'Existence check plus verdict in a couple of seconds, so reported links do not pile up in the queue.',
      },
      {
        title: 'Network context',
        body: 'Each host is resolved to its IP and country and plotted on the network map.',
      },
      {
        title: 'Self-hosted API',
        body: 'The Flask REST API (POST /api/predict) runs on your own server and can be called from other tools.',
      },
    ],
  },
];

@Component({
  selector: 'app-use-cases',
  standalone: true,
  templateUrl: './use-cases.html',
  styleUrl: './use-cases.css',
})
export class UseCasesComponent {
  protected readonly cases = USE_CASES;
  protected readonly activeIndex = signal(0);
  protected readonly active = computed(() => this.cases[this.activeIndex()]);

  private readonly tabs = viewChildren<ElementRef<HTMLButtonElement>>('tab');

  constructor() {
    // Footer links open a specific tab via ?case=<id>.
    inject(ActivatedRoute)
      .queryParamMap.pipe(takeUntilDestroyed())
      .subscribe((params) => {
        const index = this.cases.findIndex((c) => c.id === params.get('case'));
        if (index >= 0) this.activeIndex.set(index);
      });
  }

  protected select(index: number): void {
    this.activeIndex.set(index);
  }

  /** Arrow/Home/End keys move between tabs (WAI-ARIA tabs pattern). */
  protected onTabKeydown(event: KeyboardEvent, index: number): void {
    const last = this.cases.length - 1;
    let next: number | null = null;
    if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    if (next === null) return;

    event.preventDefault();
    this.select(next);
    this.tabs()[next]?.nativeElement.focus();
  }

  protected pad(n: number): string {
    return String(n).padStart(2, '0');
  }
}
