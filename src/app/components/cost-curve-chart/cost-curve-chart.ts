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
  protected readonly svgHeight = 220;
  private readonly padX = 48;
  private readonly padY = 20;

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

  protected readonly polylinePoints = computed(() => {
    const pts = this.history();
    if (!pts.length) {
      return '';
    }
    const { minCost, maxCost, maxEpoch } = this.bounds();
    const usableW = this.svgWidth - this.padX * 2;
    const usableH = this.svgHeight - this.padY * 2;

    return pts
      .map((p) => {
        const x = this.padX + (p.epoch / maxEpoch) * usableW;
        const yRatio = (p.cost - minCost) / (maxCost - minCost);
        const y = this.svgHeight - this.padY - yRatio * usableH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  });

  protected readonly initialCost = computed(() => this.history()[0]?.cost ?? null);
  protected readonly finalCost = computed(() => {
    const pts = this.history();
    return pts.length ? pts[pts.length - 1].cost : null;
  });
}
