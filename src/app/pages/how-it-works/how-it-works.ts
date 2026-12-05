import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import {
  DECISION_THRESHOLD,
  LEXICAL_FEATURE_DEFINITIONS,
  SHORTENING_HOSTS,
  SPECIAL_CHARACTERS,
  SUSPICIOUS_KEYWORDS,
} from '../../core/config/feature-definitions';

@Component({
  selector: 'app-how-it-works-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './how-it-works.html',
  styleUrl: './how-it-works.css',
})
export class HowItWorksPageComponent {
  protected readonly features = LEXICAL_FEATURE_DEFINITIONS;
  protected readonly keywords = SUSPICIOUS_KEYWORDS;
  protected readonly shorteningHosts = SHORTENING_HOSTS;
  protected readonly specialChars = SPECIAL_CHARACTERS;
  protected readonly threshold = DECISION_THRESHOLD;
}
