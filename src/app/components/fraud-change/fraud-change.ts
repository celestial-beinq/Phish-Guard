import { Component, inject } from '@angular/core';
import { SoundService } from '../../core/services/sound.service';
import { RevealDirective } from '../../shared/directives/reveal.directive';

/** "What needs to change?": four areas for action, as folder cards. */
@Component({
  selector: 'app-fraud-change',
  imports: [RevealDirective],
  standalone: true,
  templateUrl: './fraud-change.html',
  styleUrl: './fraud-change.css',
})
export class FraudChangeComponent {
  protected readonly sound = inject(SoundService);

  protected readonly actions = [
    {
      title: 'Make legitimate careers visible.',
      body: 'Give young people access to practical skills, career guidance, mentorship and examples of people earning honestly.',
      icon: 'bi-pc-display',
      tone: 'green',
    },
    {
      title: 'Strengthen families and communities.',
      body: 'Parents, teachers and community leaders play a role in shaping what young people consider acceptable and achievable.',
      icon: 'bi-people-fill',
      tone: 'yellow',
    },
    {
      title: 'Create real economic opportunities.',
      body: 'Talent needs somewhere to go. Young people need access to the tools, support and opportunities to turn their abilities into legitimate income.',
      icon: 'bi-coin',
      tone: 'pink',
    },
    {
      title: 'Build safer digital spaces.',
      body: 'Platforms, financial institutions, government and communities must work together to make it harder for fraud to thrive.',
      icon: 'bi-shield-lock-fill',
      tone: 'red',
    },
  ];
}
