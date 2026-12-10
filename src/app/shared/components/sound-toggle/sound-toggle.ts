import { Component, inject } from '@angular/core';
import { SoundService } from '../../../core/services/sound.service';

/** Floating on/off switch for interface sounds. */
@Component({
  selector: 'app-sound-toggle',
  standalone: true,
  template: `
    <button
      type="button"
      class="pg-sound-toggle"
      [class.is-on]="sound.enabled()"
      [attr.aria-pressed]="sound.enabled()"
      [attr.aria-label]="sound.enabled() ? 'Sound on. Turn sound off' : 'Sound off. Turn sound on'"
      [title]="sound.enabled() ? 'Sound on' : 'Sound off'"
      (click)="sound.toggle()"
    >
      <i class="bi" [class.bi-volume-up-fill]="sound.enabled()" [class.bi-volume-mute-fill]="!sound.enabled()" aria-hidden="true"></i>
      <span class="pg-sound-label">{{ sound.enabled() ? 'Sound on' : 'Sound off' }}</span>
    </button>
  `,
  styles: `
    .pg-sound-toggle {
      position: fixed;
      right: 1.25rem;
      bottom: 1.25rem;
      z-index: 1030;
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      height: 2.5rem;
      padding: 0 1rem 0 0.875rem;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 999px;
      background-color: rgba(17, 17, 17, 0.88);
      color: rgba(255, 255, 255, 0.7);
      font-size: 0.8125rem;
      font-weight: 600;
      box-shadow: 0 8px 24px -12px rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(6px);
      transition: color 0.15s ease, background-color 0.15s ease;
    }
    .pg-sound-toggle .bi { font-size: 1rem; }
    .pg-sound-toggle.is-on { color: #ffffff; }
    .pg-sound-toggle.is-on .bi { color: var(--c-accent); }
    .pg-sound-toggle:hover { background-color: #111111; }
    .pg-sound-toggle:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
    @media (max-width: 575.98px) {
      .pg-sound-toggle { width: 2.5rem; padding: 0; justify-content: center; }
      .pg-sound-label { display: none; }
    }
  `,
})
export class SoundToggleComponent {
  protected readonly sound = inject(SoundService);
}
