import { CommonModule } from '@angular/common';
import { Component, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { validateWebsiteUrl } from '../../core/utils/url-validator.util';

interface SampleUrlPreset {
  label: string;
  url: string;
  hint: string;
}

@Component({
  selector: 'app-url-input-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './url-input-form.html',
  styleUrl: './url-input-form.css',
})
export class UrlInputFormComponent {
  readonly isLoading = input<boolean>(false);
  readonly apiError = input<string | null>(null);
  readonly initialUrl = input<string>('');

  readonly submittedUrl = output<string>();
  readonly cleared = output<void>();

  protected readonly urlValue = signal<string>('');
  protected readonly validationError = signal<string | null>(null);

  protected readonly samplePresets: readonly SampleUrlPreset[] = [
    {
      label: 'Legitimate example',
      url: 'https://www.wikipedia.org/wiki/Logistic_regression',
      hint: 'Clean HTTPS domain, no suspicious keywords',
    },
    {
      label: 'Spec example (suspicious)',
      url: 'http://secure-login.paypal.com.example.net/verify?id=1',
      hint: 'Example from Section 3.6.3 (3 subdomains, HTTP, 3 keywords)',
    },
    {
      label: 'Raw IP lure',
      url: 'http://192.168.10.24/bank/signin?confirm=account&update=1',
      hint: 'Numeric IPv4 host + suspicious keywords + special characters',
    },
  ];

  constructor() {
    effect(() => {
      const next = this.initialUrl();
      if (next) {
        this.urlValue.set(next);
        this.validationError.set(null);
      }
    });
  }

  protected onInputChange(value: string): void {
    this.urlValue.set(value);
    if (this.validationError()) {
      this.validationError.set(null);
    }
  }

  protected onSubmit(): void {
    const check = validateWebsiteUrl(this.urlValue());
    if (!check.valid) {
      this.validationError.set(check.errorMessage ?? 'Invalid URL.');
      return;
    }

    this.validationError.set(null);
    this.submittedUrl.emit(this.urlValue().trim());
  }

  protected applySample(preset: SampleUrlPreset): void {
    this.urlValue.set(preset.url);
    this.validationError.set(null);
    this.submittedUrl.emit(preset.url);
  }

  protected resetForm(): void {
    this.urlValue.set('');
    this.validationError.set(null);
    this.cleared.emit();
  }
}
