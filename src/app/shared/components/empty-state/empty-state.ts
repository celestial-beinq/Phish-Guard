import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <div class="pg-card text-center py-5 px-4">
      <div
        class="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
        style="width: 3.5rem; height: 3.5rem; background: #eff6ff; color: #2563eb; font-size: 1.5rem;"
      >
        <i [class]="'bi ' + icon()"></i>
      </div>
      <h3 class="h5 fw-bold mb-2">{{ title() }}</h3>
      <p class="text-body-secondary mb-0 mx-auto" style="max-width: 34rem;">
        {{ description() }}
      </p>
      <div class="mt-3">
        <ng-content />
      </div>
    </div>
  `,
})
export class EmptyStateComponent {
  readonly icon = input<string>('bi-shield-check');
  readonly title = input.required<string>();
  readonly description = input.required<string>();
}
