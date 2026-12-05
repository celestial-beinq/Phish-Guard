import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';

export type BadgeTone = 'danger' | 'success' | 'warning' | 'neutral';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="badge rounded-pill px-3 py-2 fw-semibold" [class]="badgeClass()">
      @if (icon()) {
        <i [class]="'bi ' + icon() + ' me-1'"></i>
      }
      {{ label() }}
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly label = input.required<string>();
  readonly tone = input<BadgeTone>('neutral');
  readonly icon = input<string>('');

  protected badgeClass(): string {
    switch (this.tone()) {
      case 'danger':
        return 'text-bg-danger';
      case 'success':
        return 'text-bg-success';
      case 'warning':
        return 'text-bg-warning';
      default:
        return 'text-bg-secondary';
    }
  }
}
