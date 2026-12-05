import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { PercentFormatPipe } from '../../shared/pipes/percent-format.pipe';

@Component({
  selector: 'app-probability-gauge',
  standalone: true,
  imports: [CommonModule, PercentFormatPipe],
  templateUrl: './probability-gauge.html',
  styleUrl: './probability-gauge.css',
})
export class ProbabilityGaugeComponent {
  readonly probability = input.required<number>();
  readonly threshold = input<number>(0.5);
  readonly linearScore = input.required<number>();

  protected readonly percentage = computed(() =>
    Math.min(100, Math.max(0, this.probability() * 100)),
  );
  protected readonly thresholdPct = computed(() =>
    Math.min(100, Math.max(0, this.threshold() * 100)),
  );
  protected readonly isPhishing = computed(() => this.probability() >= this.threshold());
}
