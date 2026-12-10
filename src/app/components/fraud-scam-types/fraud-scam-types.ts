import { Component, inject } from '@angular/core';
import { SoundService } from '../../core/services/sound.service';
import { RevealDirective } from '../../shared/directives/reveal.directive';

/** "The scams have evolved": intro plus the fraud types covered in the report. */
@Component({
  selector: 'app-fraud-scam-types',
  imports: [RevealDirective],
  standalone: true,
  templateUrl: './fraud-scam-types.html',
  styleUrl: './fraud-scam-types.css',
})
export class FraudScamTypesComponent {
  protected readonly sound = inject(SoundService);

  protected readonly types = [
    { label: 'Business email compromise', icon: 'bi-envelope-paper-fill' },
    { label: 'Fake investment platforms', icon: 'bi-graph-up-arrow' },
    { label: 'Phishing links', icon: 'bi-link-45deg' },
    { label: 'Account takeovers', icon: 'bi-person-fill-lock' },
    { label: 'Advance-fee schemes', icon: 'bi-cash-stack' },
  ];
}
