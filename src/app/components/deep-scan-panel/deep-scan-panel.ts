import { Component, computed, input } from '@angular/core';
import { DeepScanInfo } from '../../core/models/prediction.model';

export const PAGE_VERDICT_LABELS = {
  phishing: 'Phishing page',
  suspicious: 'Suspicious',
  legitimate: 'Looks legitimate',
  inconclusive: 'Inconclusive',
} as const;

/** "Page check" section of a scan result: what the deep scan found in the page's HTML. */
@Component({
  selector: 'app-deep-scan-panel',
  standalone: true,
  templateUrl: './deep-scan-panel.html',
  styleUrl: './deep-scan-panel.css',
})
export class DeepScanPanelComponent {
  readonly deepScan = input.required<DeepScanInfo>();

  protected readonly analysis = computed(() => this.deepScan().analysis ?? null);
  protected readonly verdictLabel = computed(() => {
    const a = this.analysis();
    return a ? PAGE_VERDICT_LABELS[a.verdict] : '';
  });
  protected readonly externalForms = computed(
    () => this.deepScan().page.forms?.filter((f) => f.external) ?? [],
  );
  protected readonly redirected = computed(() => {
    const page = this.deepScan().page;
    return page.redirects.length > 0 && page.finalUrl !== page.requestedUrl;
  });

  /** Colour of the section, from the page verdict. */
  protected readonly tone = computed(() => {
    switch (this.analysis()?.verdict) {
      case 'legitimate':
        return 'safe';
      case 'phishing':
        return 'danger';
      case 'suspicious':
        return 'warn';
      default:
        return 'neutral';
    }
  });
  protected readonly icon = computed(() => {
    switch (this.tone()) {
      case 'safe':
        return 'bi-file-earmark-check';
      case 'danger':
        return 'bi-file-earmark-x';
      case 'warn':
        return 'bi-exclamation-triangle';
      default:
        return 'bi-eye-slash';
    }
  });
  protected readonly hasFacts = computed(() => {
    const ds = this.deepScan();
    return (
      !!this.analysis()?.impersonatedBrand ||
      !!ds.page.title ||
      ds.page.hasPasswordField !== undefined ||
      this.externalForms().length > 0 ||
      this.redirected() ||
      ds.page.certificateValid === false
    );
  });
}
