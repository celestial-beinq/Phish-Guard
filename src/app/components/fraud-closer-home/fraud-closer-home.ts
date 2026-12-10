import { Component } from '@angular/core';

/** "Fraud is coming closer to home": domestic fraud figures from the report. */
@Component({
  selector: 'app-fraud-closer-home',
  standalone: true,
  templateUrl: './fraud-closer-home.html',
  styleUrl: './fraud-closer-home.css',
})
export class FraudCloserHomeComponent {
  protected readonly nigeria = 4200;
  protected readonly africa = 3153;
  protected readonly max = 4200;
}
