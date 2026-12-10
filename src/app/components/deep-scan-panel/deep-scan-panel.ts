import { Component, computed, input, output } from '@angular/core';
import { DeepScanInfo } from '../../core/models/prediction.model';

const VERDICT_LABELS = {
  phishing: 'Phishing page',
  suspicious: 'Suspicious',
  legitimate: 'Looks legitimate',
  inconclusive: 'Inconclusive',
} as const;

/** Opt-in AI deep scan: offers the scan, shows progress, then Claude's page verdict. */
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

  protected readonly ai = computed(() => this.deepScan()?.ai ?? null);
  protected readonly verdictLabel = computed(() => {
    const ai = this.ai();
    return ai ? VERDICT_LABELS[ai.verdict] : '';
  });
  protected readonly externalForms = computed(
    () => this.deepScan()?.page.forms?.filter((f) => f.external) ?? [],
  );
  protected readonly redirected = computed(() => {
    const page = this.deepScan()?.page;
    return !!page && page.redirects.length > 0 && page.finalUrl !== page.requestedUrl;
  });
}
