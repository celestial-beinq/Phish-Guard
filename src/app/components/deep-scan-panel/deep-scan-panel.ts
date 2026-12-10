import { Component, computed, input, output } from '@angular/core';
import { DeepScanInfo } from '../../core/models/prediction.model';

const VERDICT_LABELS = {
  phishing: 'Phishing page',
  suspicious: 'Suspicious',
  legitimate: 'Looks legitimate',
  inconclusive: 'Inconclusive',
} as const;

/** Opt-in deep scan: offers the scan, shows progress, then the page analysis verdict. */
@Component({
  selector: 'app-deep-scan-panel',
  standalone: true,
  templateUrl: './deep-scan-panel.html',
  styleUrl: './deep-scan-panel.css',
})
export class DeepScanPanelComponent {
  readonly deepScan = input<DeepScanInfo | undefined>(undefined);
  readonly loading = input<boolean>(false);
  readonly error = input<string | null>(null);
  readonly scanRequested = output<void>();

  protected readonly analysis = computed(() => this.deepScan()?.analysis ?? null);
  protected readonly verdictLabel = computed(() => {
    const a = this.analysis();
    return a ? VERDICT_LABELS[a.verdict] : '';
  });
  protected readonly externalForms = computed(
    () => this.deepScan()?.page.forms?.filter((f) => f.external) ?? [],
  );
  protected readonly redirected = computed(() => {
    const page = this.deepScan()?.page;
    return !!page && page.redirects.length > 0 && page.finalUrl !== page.requestedUrl;
  });
}
