import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { CostHistoryPoint } from '../../core/models/model-metrics.model';

@Component({
  selector: 'app-cost-curve-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cost-curve-chart.html',
  styleUrl: './cost-curve-chart.css',
})
export class CostCurveChartComponent {
  readonly history = input.required<CostHistoryPoint[]>();
  readonly learningRate = input.required<number>();
  readonly epochsCompleted = input.required<number>();

  protected readonly svgWidth = 640;
  protected readonly svgHeight = 230;
  private readonly padX = 54;
  private readonly padRight = 24;
  private readonly padY = 22;
  private readonly padBottom = 30;

  protected readonly bounds = computed(() => {
    const pts = this.history();
    if (!pts.length) {
      return { minCost: 0, maxCost: 1, maxEpoch: 1 };
    }
    const costs = pts.map((p) => p.cost);
    const minCost = Math.min(...costs);
    const maxCost = Math.max(...costs);
    const maxEpoch = Math.max(...pts.map((p) => p.epoch), 1);
    return { minCost, maxCost: maxCost === minCost ? minCost + 1 : maxCost, maxEpoch };
  });

  protected readonly mappedPoints = computed(() => {
    const pts = this.history();
    if (!pts.length) {
      return [];
    }
    const { minCost, maxCost, maxEpoch } = this.bounds();
    const usableW = this.svgWidth - this.padX - this.padRight;
    const usableH = this.svgHeight - this.padY - this.padBottom;

    return pts.map((p) => {
      const x = this.padX + (p.epoch / maxEpoch) * usableW;
      const yRatio = (p.cost - minCost) / (maxCost - minCost);
      const y = this.svgHeight - this.padBottom - yRatio * usableH;
      return { x, y };
    });
  });

  protected readonly polylinePoints = computed(() =>
    this.mappedPoints()
      .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
      .join(' '),
  );

  protected readonly areaPoints = computed(() => {
    const pts = this.mappedPoints();
    if (!pts.length) {
      return '';
    }
    const bottomY = this.svgHeight - this.padBottom;
    const first = pts[0];
    const last = pts[pts.length - 1];
    const lineStr = pts.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');
    return `${first.x.toFixed(1)},${bottomY} ${lineStr} ${last.x.toFixed(1)},${bottomY}`;
  });

  protected readonly startPoint = computed(() => this.mappedPoints()[0] ?? null);
  protected readonly endPoint = computed(() => {
    const pts = this.mappedPoints();
    return pts.length ? pts[pts.length - 1] : null;
  });

  protected readonly initialCost = computed(() => this.history()[0]?.cost ?? null);
  protected readonly finalCost = computed(() => {
    const pts = this.history();
    return pts.length ? pts[pts.length - 1].cost : null;
  });

  protected readonly plotBottom = this.svgHeight - this.padBottom;
  protected readonly plotRight = this.svgWidth - this.padRight;
  protected readonly midCost = computed(
    () => (this.bounds().minCost + this.bounds().maxCost) / 2,
  );
  protected readonly midY = (this.padY + (this.svgHeight - this.padBottom)) / 2;
}
