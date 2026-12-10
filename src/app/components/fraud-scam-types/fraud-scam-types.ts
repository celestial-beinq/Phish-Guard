import { Component } from '@angular/core';

/** "The scams have evolved": intro plus the fraud types covered in the report. */
@Component({
  selector: 'app-fraud-scam-types',
  standalone: true,
  templateUrl: './fraud-scam-types.html',
  styleUrl: './fraud-scam-types.css',
})
export class FraudScamTypesComponent {
  protected readonly types = [
    { label: 'Business email compromise', icon: 'bi-envelope-paper-fill' },
    { label: 'Fake investment platforms', icon: 'bi-graph-up-arrow' },
    { label: 'Phishing links', icon: 'bi-link-45deg' },
    { label: 'Account takeovers', icon: 'bi-person-fill-lock' },
    { label: 'Advance-fee schemes', icon: 'bi-cash-stack' },
  ];
}
