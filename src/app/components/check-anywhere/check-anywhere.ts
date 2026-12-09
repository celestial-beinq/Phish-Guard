import { Component, computed, ElementRef, output, signal, viewChildren } from '@angular/core';

interface SourceSample {
  id: string;
  label: string;
  body: string;
  icon: string;
  /** How the message appears in the preview. */
  channel: string;
  from: string;
  message: string;
  link: string;
  /** Illustrative model output for the example link. */
  probability: string;
  signals: readonly { icon: string; text: string }[];
}

/** All example links use made-up domains or documentation IP ranges; none are real sites. */
const SOURCES: readonly SourceSample[] = [
  {
    id: 'email',
    label: 'From email',
    body: 'Copy the link from a suspicious email before you click it, and check it in seconds.',
    icon: 'bi-envelope-fill',
    channel: 'Email',
    from: 'Account Security <alerts@secure-mail.example>',
    message: 'We noticed an unusual sign-in. Verify your account within 24 hours to avoid suspension.',
    link: 'http://secure-login.verify-account.bank-update.example/signin',
    probability: '96.4%',
    signals: [
      { icon: 'bi-type', text: 'Keywords: secure, login, verify' },
      { icon: 'bi-diagram-3', text: '3 stacked subdomains' },
      { icon: 'bi-unlock', text: 'No HTTPS' },
    ],
  },
  {
    id: 'sms',
    label: 'From SMS & chats',
    body: 'Prize, delivery and bank texts are a favourite trick. Check the link before you open it.',
    icon: 'bi-chat-dots-fill',
    channel: 'SMS',
    from: '+44 7700 900123',
    message: 'Congratulations! You have won a £500 voucher. Claim it today:',
    link: 'http://203.0.113.45/claim-reward?ref=77',
    probability: '91.2%',
    signals: [
      { icon: 'bi-hdd-network', text: 'Raw IP address instead of a domain' },
      { icon: 'bi-unlock', text: 'No HTTPS' },
      { icon: 'bi-hash', text: 'Special characters in query' },
    ],
  },
  {
    id: 'social',
    label: 'From social posts',
    body: 'Giveaway and “free followers” links spread fast. Know what is behind them first.',
    icon: 'bi-at',
    channel: 'Social post',
    from: '@growth.tips.daily',
    message: 'Get 1,000 free followers in 10 minutes 🔥 Log in with your account here:',
    link: 'https://free-followers-login-now.example/connect',
    probability: '88.7%',
    signals: [
      { icon: 'bi-dash-lg', text: '3 hyphens in the domain' },
      { icon: 'bi-type', text: 'Keyword: login' },
      { icon: 'bi-rulers', text: 'Long, wordy hostname' },
    ],
  },
];

@Component({
  selector: 'app-check-anywhere',
  standalone: true,
  templateUrl: './check-anywhere.html',
  styleUrl: './check-anywhere.css',
})
export class CheckAnywhereComponent {
  /** Asks the page to focus its main URL scanner. */
  readonly scanRequested = output<void>();

  protected readonly sources = SOURCES;
  protected readonly activeIndex = signal(0);
  protected readonly active = computed(() => this.sources[this.activeIndex()]);
  /** Auto-rotation pauses while the pointer or keyboard focus is inside. */
  protected readonly paused = signal(false);

  private readonly tabs = viewChildren<ElementRef<HTMLButtonElement>>('tab');

  protected select(index: number): void {
    this.activeIndex.set(index);
  }

  /** Fired when the active row's progress bar fills: move on to the next source. */
  protected advance(): void {
    this.activeIndex.update((i) => (i + 1) % this.sources.length);
  }

  protected onTabKeydown(event: KeyboardEvent, index: number): void {
    const count = this.sources.length;
    let next: number;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        next = (index + 1) % count;
        break;
      case 'ArrowUp':
      case 'ArrowLeft':
        next = (index - 1 + count) % count;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = count - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.select(next);
    this.tabs()[next]?.nativeElement.focus();
  }
}
