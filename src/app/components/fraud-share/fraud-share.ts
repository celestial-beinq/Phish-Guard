import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { KeyPhysics, KeySounds } from './key-physics';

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

  private readonly keyRow = viewChild<ElementRef<HTMLElement>>('keyRow');
  private physics: KeyPhysics | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const row = this.keyRow()?.nativeElement;
      if (!row) return;
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // Pop the keys in when the row scrolls into view.
      if (reduceMotion || !('IntersectionObserver' in window)) {
        row.classList.add('is-in');
      } else {
        const io = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            row.classList.add('is-in');
            io.disconnect();
          },
          { threshold: 0.3 },
        );
        io.observe(row);
        destroyRef.onDestroy(() => io.disconnect());
      }

      // Throwable keys (skipped for reduced motion).
      if (reduceMotion) return;
      const sounds = new KeySounds();
      const ceiling = () => {
        const nav = document.querySelector('.c-nav-fixed');
        return nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0;
      };
      this.physics = new KeyPhysics(sounds, ceiling);
      const unlockEvents = ['pointerdown', 'keydown'] as const;
      unlockEvents.forEach((ev) => window.addEventListener(ev, sounds.unlock, { capture: true }));

      destroyRef.onDestroy(() => {
        unlockEvents.forEach((ev) => window.removeEventListener(ev, sounds.unlock, { capture: true }));
        this.physics?.destroy();
        this.physics = null;
        sounds.close();
      });
    });
  }

  /** Brushing over a key throws it (only real pointer movement counts). */
  protected onKeyMove(event: PointerEvent, key: HTMLElement): void {
    if (!event.movementX && !event.movementY) return;
    this.physics?.launch(key);
  }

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
