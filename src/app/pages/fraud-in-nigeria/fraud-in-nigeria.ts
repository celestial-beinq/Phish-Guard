import { Component, inject } from '@angular/core';
import { FraudChangeComponent } from '../../components/fraud-change/fraud-change';
import { FraudCloserHomeComponent } from '../../components/fraud-closer-home/fraud-closer-home';
import { FraudScamTypesComponent } from '../../components/fraud-scam-types/fraud-scam-types';
import { FraudShareComponent } from '../../components/fraud-share/fraud-share';
import { FraudWarningsComponent } from '../../components/fraud-warnings/fraud-warnings';
import { FraudYouthSurveyComponent } from '../../components/fraud-youth-survey/fraud-youth-survey';
import { SoundService } from '../../core/services/sound.service';
import { SoundToggleComponent } from '../../shared/components/sound-toggle/sound-toggle';
import { CountUpDirective } from '../../shared/directives/count-up.directive';
import { RevealDirective } from '../../shared/directives/reveal.directive';

interface FraudStat {
  value: string;
  label: string;
  note?: string;
}

interface Stage {
  step: string;
  title: string;
  body: string;
}

/** Context page: fraud culture in Nigeria (figures from the 2026 report Understanding Fraud Culture in Nigeria). */
@Component({
  selector: 'app-fraud-in-nigeria-page',
  standalone: true,
  imports: [
    FraudYouthSurveyComponent,
    FraudScamTypesComponent,
    FraudCloserHomeComponent,
    FraudWarningsComponent,
    FraudChangeComponent,
    FraudShareComponent,
    RevealDirective,
    CountUpDirective,
    SoundToggleComponent,
  ],
  templateUrl: './fraud-in-nigeria.html',
  styleUrl: './fraud-in-nigeria.css',
})
export class FraudInNigeriaPageComponent {
  protected readonly sound = inject(SoundService);

  protected readonly stats: readonly FraudStat[] = [
    {
      value: '₦1.1 trillion',
      label: 'Lost to cybercrime in Nigeria between 2017 and 2023.',
      note: 'Across banks, telecommunications companies and government agencies.',
    },
    {
      value: '₦52.26 billion',
      label: 'Lost by Nigerian financial institutions to domestic fraud in 2024.',
    },
  ];

  protected readonly stages: readonly Stage[] = [
    {
      step: 'First',
      title: '12 years old',
      body: 'Children can be introduced to informal fraud networks and training communities.',
    },
    {
      step: 'Then',
      title: 'Trusted relationships',
      body: 'Friends, older siblings and neighbourhood contacts can become entry points.',
    },
    {
      step: 'Later',
      title: 'By 16 years old',
      body: 'Some young people have already begun to see fraud as part of their identity.',
    },
  ];
}
