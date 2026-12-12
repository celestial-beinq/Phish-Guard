import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LEXICAL_FEATURE_DEFINITIONS } from '../../core/config/feature-definitions';
import { LexicalFeatureItem, PredictResponse } from '../../core/models/prediction.model';
import { PhishingApiService } from '../../core/services/phishing-api.service';
import { SoundService } from '../../core/services/sound.service';
import { CountUpDirective } from '../../shared/directives/count-up.directive';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { SoundToggleComponent } from '../../shared/components/sound-toggle/sound-toggle';
import { QUIZ_QUESTIONS, QuizAnswer, QuizQuestion } from './quiz-questions';

type Phase = 'intro' | 'question' | 'done';

type ModelResult =
  | { status: 'loading' }
  | { status: 'ok'; result: PredictResponse }
  | { status: 'error'; message: string };

interface AnswerRecord {
  question: QuizQuestion;
  guess: QuizAnswer;
  correct: boolean;
}

interface Signal {
  name: string;
  value: string;
  /** 0–1, relative to the strongest signal shown. */
  strength: number;
}

const BINARY = new Set(
  LEXICAL_FEATURE_DEFINITIONS.filter((f) => f.valueType === 'binary').map((f) => f.symbol),
);

@Component({
  selector: 'app-spot-the-phish-page',
  standalone: true,
  imports: [RouterLink, CountUpDirective, RevealDirective, SoundToggleComponent],
  templateUrl: './spot-the-phish.html',
  styleUrl: './spot-the-phish.css',
})
export class SpotThePhishPageComponent {
  private readonly api = inject(PhishingApiService);
  protected readonly sound = inject(SoundService);

  protected readonly total = QUIZ_QUESTIONS.length;
  protected readonly phase = signal<Phase>('intro');
  protected readonly order = signal<readonly QuizQuestion[]>(QUIZ_QUESTIONS);
  protected readonly index = signal(0);
  protected readonly answers = signal<AnswerRecord[]>([]);
  private readonly modelResults = signal<Record<string, ModelResult>>({});

  private readonly nextButton = viewChild<ElementRef<HTMLButtonElement>>('nextBtn');
  private readonly questionHeading = viewChild<ElementRef<HTMLElement>>('questionHeading');

  protected readonly question = computed(() => this.order()[this.index()]);
  /** The answer for the current question, once given. */
  protected readonly current = computed(() =>
    this.answers().find((a) => a.question.id === this.question().id),
  );
  protected readonly score = computed(() => this.answers().filter((a) => a.correct).length);
  protected readonly progress = computed(
    () => ((this.index() + (this.current() ? 1 : 0)) / this.total) * 100,
  );
  protected readonly model = computed<ModelResult>(
    () => this.modelResults()[this.question().id] ?? { status: 'loading' },
  );

  /** The three features that pushed hardest towards the model's own verdict. */
  protected readonly signals = computed<Signal[]>(() => {
    const m = this.model();
    if (m.status !== 'ok') return [];
    const towardPhishing = m.result.predictedLabel === 1;
    const picked = m.result.features
      .filter((f) => (towardPhishing ? f.contribution > 0 : f.contribution < 0))
      .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
      .slice(0, 3);
    const max = Math.max(...picked.map((f) => Math.abs(f.contribution)), 1e-9);
    return picked.map((f) => ({
      name: f.name,
      value: this.describe(f),
      strength: Math.abs(f.contribution) / max,
    }));
  });

  protected readonly verdict = computed(() => {
    const s = this.score();
    if (s === this.total) return { title: 'Perfect score', copy: 'You read every link like a pro. Share the quiz with someone who clicks first and asks later.' };
    if (s >= 8) return { title: 'Sharp eyes', copy: 'You caught almost everything. Look back at the ones you missed: the clues are usually in the domain.' };
    if (s >= 5) return { title: 'Getting there', copy: 'Phishing links are designed to look normal. The quickest win: find the real domain right before the first “/”.' };
    return { title: 'Worth another look', copy: 'These are tricky by design. Read the clues below, then try again: most people improve a lot on a second go.' };
  });

  protected start(): void {
    this.order.set(this.shuffle(QUIZ_QUESTIONS));
    this.index.set(0);
    this.answers.set([]);
    this.phase.set('question');
    this.sound.pop();
    this.prefetch(0);
    this.prefetch(1);
    this.toTop();
    this.focusQuestion();
  }

  protected guess(guess: QuizAnswer): void {
    if (this.current()) return;
    const question = this.question();
    const correct = guess === question.answer;
    this.answers.update((list) => [...list, { question, guess, correct }]);
    if (correct) this.sound.pop();
    else this.sound.thunk();
    setTimeout(() => this.nextButton()?.nativeElement.focus({ preventScroll: true }));
  }

  protected next(): void {
    if (this.index() + 1 >= this.total) {
      this.phase.set('done');
      this.sound.pop();
      this.toTop();
      return;
    }
    this.index.update((i) => i + 1);
    this.sound.rustle();
    this.prefetch(this.index() + 1);
    this.toTop();
    this.focusQuestion();
  }

  protected retryModel(): void {
    const id = this.question().id;
    this.modelResults.update((r) => {
      const next = { ...r };
      delete next[id];
      return next;
    });
    this.prefetch(this.index());
  }

  protected modelAgrees(m: PredictResponse, q: QuizQuestion): boolean {
    return (m.predictedLabel === 1) === (q.answer === 'phishing');
  }

  protected percent(p: number): string {
    return `${(p * 100).toFixed(p >= 0.995 || p <= 0.005 ? 0 : 1)}%`;
  }

  private prefetch(i: number): void {
    const q = this.order()[i];
    if (!q || this.modelResults()[q.id]) return;
    this.setModel(q.id, { status: 'loading' });
    this.api.classifyUrl(q.url).subscribe({
      next: (result) => this.setModel(q.id, { status: 'ok', result }),
      error: (err: Error) => this.setModel(q.id, { status: 'error', message: err.message }),
    });
  }

  private setModel(id: string, value: ModelResult): void {
    this.modelResults.update((r) => ({ ...r, [id]: value }));
  }

  private describe(f: LexicalFeatureItem): string {
    if (BINARY.has(f.symbol)) return f.rawValue ? 'Yes' : 'No';
    return String(f.rawValue);
  }

  /**
   * Each step swaps the content in place, so the browser keeps the old scroll position. Going
   * from a long feedback panel to a short question would leave the reader at the footer.
   */
  private toTop(): void {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }

  private focusQuestion(): void {
    setTimeout(() => this.questionHeading()?.nativeElement.focus({ preventScroll: true }));
  }

  private shuffle<T>(items: readonly T[]): T[] {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}
