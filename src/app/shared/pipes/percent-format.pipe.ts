import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'percentFormat',
  standalone: true,
})
export class PercentFormatPipe implements PipeTransform {
  transform(value: number | null | undefined, decimals = 2): string {
    if (value === null || value === undefined || Number.isNaN(value)) {
      return '—';
    }
    return `${(value * 100).toFixed(decimals)}%`;
  }
}
