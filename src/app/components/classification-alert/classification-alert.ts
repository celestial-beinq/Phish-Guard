import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { PredictResponse } from '../../core/models/prediction.model';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge';
import { PercentFormatPipe } from '../../shared/pipes/percent-format.pipe';

@Component({
  selector: 'app-classification-alert',
  standalone: true,
  imports: [CommonModule, StatusBadgeComponent, PercentFormatPipe],
  templateUrl: './classification-alert.html',
  styleUrl: './classification-alert.css',
})
export class ClassificationAlertComponent {
  readonly result = input.required<PredictResponse>();

  protected readonly isPhishing = computed(() => this.result().predictedLabel === 1);
  protected readonly trusted = computed(() => this.result().trustedDomain ?? null);
  protected readonly aiFlagged = computed(
    () => this.result().verdictSource === 'ai_page_analysis',
  );
}
