import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';
import { LexicalFeatureItem } from '../../core/models/prediction.model';

@Component({
  selector: 'app-feature-breakdown',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './feature-breakdown.html',
  styleUrl: './feature-breakdown.css',
})
export class FeatureBreakdownComponent {
  readonly features = input.required<LexicalFeatureItem[]>();
}
