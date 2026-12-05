import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { PercentFormatPipe } from '../../shared/pipes/percent-format.pipe';

@Component({
  selector: 'app-probability-gauge',
  standalone: true,
  imports: [CommonModule, PercentFormatPipe],
  templateUrl: './probability-gauge.html',
  styleUrl: './probability-gauge.css',
})
export class ProbabilityGaugeComponent {
  readonly probability = input.required<number>();
  readonly threshold = input<number>(0.5);
  readonly linearScore = input.required<number>();

  protected readonly svgW = 420;
  protected readonly svgH = 185;
  private readonly padL = 42;
  private readonly padR = 18;
  private readonly padT = 18;
  private readonly padB = 28;

  protected readonly percentage = computed(() =>
    Math.min(100, Math.max(0, this.probability() * 100)),
  );
  protected readonly thresholdPct = computed(() =>
    Math.min(100, Math.max(0, this.threshold() * 100)),
  );
  protected readonly isPhishing = computed(() => this.probability() >= this.threshold());

  protected readonly sigmoidCurvePoints = computed(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 64; i++) {
      const z = -8 + (16 * i) / 64;
      const y = 1 / (1 + Math.exp(-z));
      pts.push(`${this.mapX(z).toFixed(1)},${this.mapY(y).toFixed(1)}`);
    }
    return pts.join(' ');
  });

  protected readonly markerPos = computed(() => {
    const clampedZ = Math.min(8, Math.max(-8, this.linearScore()));
    return {
      x: this.mapX(clampedZ),
      y: this.mapY(this.probability()),
    };
  });

  protected readonly thresholdLineY = computed(() => this.mapY(this.threshold()));
  protected readonly zeroLineX = computed(() => this.mapX(0));
  protected readonly plotRight = this.svgW - this.padR;
  protected readonly plotBottom = this.svgH - this.padB;

  private mapX(z: number): number {
    const usableW = this.svgW - this.padL - this.padR;
    return this.padL + ((z + 8) / 16) * usableW;
  }

  private mapY(prob: number): number {
    const usableH = this.svgH - this.padT - this.padB;
    return this.svgH - this.padB - prob * usableH;
  }
}
