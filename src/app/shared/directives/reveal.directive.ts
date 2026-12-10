import { afterNextRender, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';
import { SoundService } from '../../core/services/sound.service';
import { onceInView, prefersReducedMotion } from './in-view';

export type RevealKind = 'up' | 'drop' | 'dropl' | 'pop' | 'stick' | 'wipe' | 'stamp' | 'type';

/**
 * Animates an element in when it scrolls into view. Styles live in styles.css under [data-rv].
 *
 *   <h2 pgReveal>…</h2>                       slides up
 *   <article pgReveal="drop" [revealDelay]="0.1">…</article>
 *   <p pgReveal="type">…</p>                   types itself out, a key sound per letter
 *
 * The hidden state is only applied in the browser, so content is never lost without JS,
 * and reduced-motion users get the content immediately.
 */
@Directive({
  selector: '[pgReveal]',
  standalone: true,
})
export class RevealDirective {
  readonly pgReveal = input<RevealKind | ''>('up');
  /** Delay in seconds, for staggering siblings. */
  readonly revealDelay = input(0);

  private readonly el: HTMLElement = inject(ElementRef).nativeElement;
  private readonly sounds = inject(SoundService);
  private timers: ReturnType<typeof setTimeout>[] = [];

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (prefersReducedMotion()) return;
      const kind = this.pgReveal() || 'up';
      const delay = this.revealDelay();

      const typing = kind === 'type' ? this.prepareTyping() : null;
      this.el.dataset['rv'] = kind;
      this.el.style.setProperty('--d', `${delay}s`);

      const stop = onceInView(
        this.el,
        () => {
          this.el.classList.add('in');
          // Hand transitions back to the component's own CSS (hover effects etc.) once done.
          this.later(() => this.el.classList.add('rv-done'), delay * 1000 + 1200);
          typing?.();
        },
        { threshold: 0.18, rootMargin: '0px 0px -6% 0px' },
      );

      destroyRef.onDestroy(() => {
        stop();
        this.timers.forEach(clearTimeout);
      });
    });
  }

  /** Empties every text node (keeping inline markup like <mark>) and returns the typing routine. */
  private prepareTyping(): () => void {
    const walker = document.createTreeWalker(this.el, NodeFilter.SHOW_TEXT);
    const nodes: { node: Text; full: string }[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      nodes.push({ node, full: node.data });
      node.data = '';
    }

    return () => {
      const caret = document.createElement('span');
      caret.className = 'pg-type-caret';
      caret.setAttribute('aria-hidden', 'true');

      let n = 0;
      let i = 0;
      const step = () => {
        while (n < nodes.length && i >= nodes[n].full.length) {
          n++;
          i = 0;
        }
        if (n >= nodes.length) {
          this.later(() => caret.remove(), 1200);
          return;
        }
        const { node, full } = nodes[n];
        node.data = full.slice(0, ++i);
        node.after(caret);
        const ch = full[i - 1];
        if (ch.trim()) this.sounds.key();
        this.later(step, 42 + Math.random() * 68 + (ch === ' ' ? 50 : 0));
      };
      this.later(step, this.revealDelay() * 1000 + 180);
    };
  }

  private later(fn: () => void, ms: number): void {
    this.timers.push(setTimeout(fn, ms));
  }
}
