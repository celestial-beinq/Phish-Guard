import {
  afterNextRender,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  untracked,
} from '@angular/core';
import { SoundService } from '../../core/services/sound.service';
import { onceInView, prefersReducedMotion } from './in-view';

const NUMBER_PATTERN = /^(\D*?)([\d,]+(?:\.\d+)?)(.*)$/s;

/**
 * Counts a figure up from zero when it scrolls into view, with a clack on every change,
 * and always finishes on the exact text given (e.g. "₦52.26bn", "77.9%", "4,200").
 * The directive owns the element's text, so leave the element empty:
 *
 *   <p class="value" [pgCountUp]="'₦52.26bn'"></p>
 *
 * If the value changes after it has been seen (e.g. switching tabs), it counts again.
 */
@Directive({
  selector: '[pgCountUp]',
  standalone: true,
})
export class CountUpDirective {
  readonly pgCountUp = input.required<string | number>();

  private readonly el: HTMLElement = inject(ElementRef).nativeElement;
  private readonly sounds = inject(SoundService);
  private animate = false;
  private seen = false;
  private raf = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);

    effect(() => {
      const text = String(this.pgCountUp());
      untracked(() => {
        if (this.seen) this.run(text);
        else this.el.textContent = text;
      });
    });

    afterNextRender(() => {
      if (prefersReducedMotion()) return;
      this.animate = true;
      const zero = this.formatter(String(this.pgCountUp()))?.(0);
      if (zero) this.el.textContent = zero;

      const stop = onceInView(
        this.el,
        () => {
          this.seen = true;
          this.run(String(this.pgCountUp()));
        },
        { threshold: 0.5 },
      );
      destroyRef.onDestroy(() => {
        stop();
        cancelAnimationFrame(this.raf);
      });
    });
  }

  private run(finalText: string): void {
    cancelAnimationFrame(this.raf);
    const fmt = this.animate ? this.formatter(finalText) : null;
    if (!fmt) {
      this.el.textContent = finalText;
      return;
    }

    const target = fmt.target;
    const start = performance.now();
    const duration = 1400 + Math.min(800, target);

    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      const next = p < 1 ? fmt(target * eased) : finalText;
      if (next !== this.el.textContent) {
        this.el.textContent = next;
        this.sounds.clack();
      }
      if (p < 1) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  /** Splits "₦52.26bn" into prefix/number/suffix and returns a formatter that keeps decimals and commas. */
  private formatter(text: string): (((v: number) => string) & { target: number }) | null {
    const match = text.match(NUMBER_PATTERN);
    if (!match) return null;
    const [, prefix, num, suffix] = match;
    const decimals = (num.split('.')[1] ?? '').length;
    const commas = num.includes(',');
    const target = parseFloat(num.replace(/,/g, ''));
    if (!Number.isFinite(target)) return null;

    const fmt = (v: number) => {
      let s = v.toFixed(decimals);
      if (commas) {
        const [int, dec] = s.split('.');
        s = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (dec ? `.${dec}` : '');
      }
      return prefix + s + suffix;
    };
    return Object.assign(fmt, { target });
  }
}
