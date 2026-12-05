import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { ConfusionMatrix } from '../../core/models/model-metrics.model';

@Component({
  selector: 'app-confusion-matrix-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './confusion-matrix-card.html',
  styleUrl: './confusion-matrix-card.css',
})
export class ConfusionMatrixCardComponent {
  readonly matrix = input.required<ConfusionMatrix>();

  protected readonly phishingActualTotal = computed(() => this.matrix().tp + this.matrix().fn);
  protected readonly legitActualTotal = computed(() => this.matrix().fp + this.matrix().tn);

  protected ratePct(count: number, denom: number): string {
    if (!denom) {
      return '0.0%';
    }
    return `${((count / denom) * 100).toFixed(1)}%`;
  }
}
