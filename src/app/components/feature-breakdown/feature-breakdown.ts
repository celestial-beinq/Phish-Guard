import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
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

  protected readonly maxContribution = computed(() => {
    const values = this.features().map((f) => Math.abs(f.contribution));
    return Math.max(...values, 0.01);
  });

  protected barWidthPct(contribution: number): number {
    return Math.min(100, (Math.abs(contribution) / this.maxContribution()) * 100);
  }
}
