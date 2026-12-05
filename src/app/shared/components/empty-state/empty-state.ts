import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <div class="card border-0 shadow-sm text-center py-5 px-4 bg-body-tertiary">
      <div class="mb-3 text-secondary fs-1">
        <i [class]="'bi ' + icon()"></i>
      </div>
      <h3 class="h5 fw-semibold mb-2">{{ title() }}</h3>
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
