import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';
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
}
