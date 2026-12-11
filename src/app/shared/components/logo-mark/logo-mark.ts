import { Component } from '@angular/core';

/** PhishGuard logo mark: a fish (the "phish") held inside a shield (the "guard"). Same artwork as public/favicon.svg. */
@Component({
  selector: 'app-logo-mark',
  standalone: true,
  template: `
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect class="tile" width="32" height="32" rx="8" />
      <path class="shield" d="M16 4.5 25.5 8v7.6c0 5.6-3.9 9.9-9.5 11.9-5.6-2-9.5-6.3-9.5-11.9V8z" />
      <path
        class="fish"
        d="M9.6 16c1.6-2.6 3.7-3.9 6.1-3.9 2 0 3.6 1 4.8 2.4l2.7-2.2v7.4l-2.7-2.2c-1.2 1.4-2.8 2.4-4.8 2.4-2.4 0-4.5-1.3-6.1-3.9z"
      />
      <circle class="eye" cx="13.3" cy="15.4" r="1" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      flex-shrink: 0;
      width: 1.9rem;
      height: 1.9rem;
      line-height: 0;
    }

    svg {
      width: 100%;
      height: 100%;
    }

    .tile,
    .fish {
      fill: var(--c-accent);
    }

    .shield,
    .eye {
      fill: #ffffff;
    }
  `,
})
export class LogoMarkComponent {}
