import { Component, computed, inject, signal } from '@angular/core';
import { SoundService } from '../../core/services/sound.service';
import { CountUpDirective } from '../../shared/directives/count-up.directive';
import { RevealDirective } from '../../shared/directives/reveal.directive';

interface SurveyStat {
  value: number;
  label: string;
}

/** "What young Nigerians know about fraud": survey stats with a 100-dot chart. */
@Component({
  selector: 'app-fraud-youth-survey',
  imports: [RevealDirective, CountUpDirective],
  standalone: true,
  templateUrl: './fraud-youth-survey.html',
  styleUrl: './fraud-youth-survey.css',
})
export class FraudYouthSurveyComponent {
  protected readonly sound = inject(SoundService);

  protected readonly stats: readonly SurveyStat[] = [
    { value: 97, label: 'Know that significant fraud happens online' },
    { value: 95, label: 'Hear fraud actively discussed in their communities' },
    { value: 16, label: 'Named Yahoo Yahoo as an online money-making method they knew about' },
  ];
  protected readonly active = signal(0);
  protected readonly current = computed(() => this.stats[this.active()]);
  protected readonly dots = Array.from({ length: 100 }, (_, i) => i);

  protected readonly options = [
    { text: 'Selling digital products', legit: true },
    { text: 'Offering tech services', legit: true },
    { text: 'Social media influencing', legit: true },
    { text: 'Yahoo Yahoo', legit: false },
  ];
}
