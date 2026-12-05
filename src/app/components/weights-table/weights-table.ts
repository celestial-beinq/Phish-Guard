import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { LearnedParameterRow } from '../../core/models/model-metrics.model';

@Component({
  selector: 'app-weights-table',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './weights-table.html',
  styleUrl: './weights-table.css',
})
export class WeightsTableComponent {
  readonly parameters = input.required<LearnedParameterRow[]>();
  readonly bias = input.required<number>();

  protected readonly maxAbsWeight = computed(() => {
    const vals = this.parameters().map((p) => Math.abs(p.weight));
    return Math.max(...vals, 0.01);
  });

  protected weightWidthPct(weight: number): number {
    return Math.min(100, (Math.abs(weight) / this.maxAbsWeight()) * 100);
  }
}
