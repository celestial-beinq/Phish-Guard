import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';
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
}
