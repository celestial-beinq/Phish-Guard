import { Component, inject } from '@angular/core';
import { SoundService } from '../../core/services/sound.service';
import { CountUpDirective } from '../../shared/directives/count-up.directive';
import { RevealDirective } from '../../shared/directives/reveal.directive';

/** "Fraud is coming closer to home": domestic fraud figures from the report. */
@Component({
  selector: 'app-fraud-closer-home',
  imports: [RevealDirective, CountUpDirective],
  standalone: true,
  templateUrl: './fraud-closer-home.html',
  styleUrl: './fraud-closer-home.css',
})
export class FraudCloserHomeComponent {
  protected readonly sound = inject(SoundService);

  protected readonly nigeria = 4200;
  protected readonly africa = 3153;
  protected readonly max = 4200;
}
