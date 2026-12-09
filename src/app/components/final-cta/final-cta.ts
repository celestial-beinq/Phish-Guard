import { Component, output } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Closing call-to-action panel: faceted light background, app icon, two actions. */
@Component({
  selector: 'app-final-cta',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './final-cta.html',
  styleUrl: './final-cta.css',
})
export class FinalCtaComponent {
  /** Emitted when the primary button is pressed (parent scrolls to the scanner). */
  readonly scanRequested = output<void>();
}
