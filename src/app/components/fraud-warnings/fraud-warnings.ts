import { Component, inject } from '@angular/core';
import { SoundService } from '../../core/services/sound.service';
import { CountUpDirective } from '../../shared/directives/count-up.directive';
import { RevealDirective } from '../../shared/directives/reveal.directive';

/** "Why warnings alone aren't enough": outreach programme survey findings as rings. */
@Component({
  selector: 'app-fraud-warnings',
  imports: [RevealDirective, CountUpDirective],
  standalone: true,
  templateUrl: './fraud-warnings.html',
  styleUrl: './fraud-warnings.css',
})
export class FraudWarningsComponent {
  protected readonly sound = inject(SoundService);

  /** Ring circumference for r = 42 (2πr). */
  protected readonly circumference = 2 * Math.PI * 42;

  protected readonly findings = [
    { value: 94, label: 'Would not use fraudulent tools', tone: 'gold' },
    { value: 81, label: 'Rejected the idea that fraud is smart work', tone: 'pink' },
    { value: 77.9, label: 'Would not associate with peers involved in fraud', tone: 'green' },
  ];

  protected dash(value: number): string {
    const filled = (value / 100) * this.circumference;
    return `${filled} ${this.circumference}`;
  }
}
