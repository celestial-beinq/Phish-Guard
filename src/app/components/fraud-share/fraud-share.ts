import { isPlatformBrowser } from '@angular/common';
import { Component, inject, PLATFORM_ID, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Closing panel: share the page, or go scan a link. */
@Component({
  selector: 'app-fraud-share',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './fraud-share.html',
  styleUrl: './fraud-share.css',
})
export class FraudShareComponent {
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly copied = signal(false);

  protected readonly keys = [
    'bi-heart-fill', 'bi-currency-exchange', 'bi-chat-dots-fill', 'bi-unlock-fill',
    'bi-exclamation-triangle-fill', 'bi-at', 'bi-wifi', 'bi-link-45deg',
  ];

  protected async share(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) return;
    const data = {
      title: 'Understanding fraud culture in Nigeria',
      text: 'Understanding fraud culture is the first step towards changing it.',
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch {
        // Cancelled or unavailable: fall back to copying the link.
      }
    }
    try {
      await navigator.clipboard.writeText(data.url);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2500);
    } catch {
      // Clipboard blocked; nothing else to do.
    }
  }
}
