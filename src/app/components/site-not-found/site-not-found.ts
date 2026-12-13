import { Component, computed, input, output } from '@angular/core';
import { NotFoundResponse } from '../../core/models/prediction.model';

/** Shown instead of a verdict when the website doesn't exist or doesn't answer. */
@Component({
  selector: 'app-site-not-found',
  standalone: true,
  templateUrl: './site-not-found.html',
  styleUrl: './site-not-found.css',
})
export class SiteNotFoundComponent {
  readonly result = input.required<NotFoundResponse>();
  readonly checkAnother = output<void>();

  /** The existence checks in order; later ones only appear once the earlier ones passed. */
  protected readonly checks = computed(() => {
    const { siteCheck, network } = this.result();
    const reason = siteCheck.reason;
    const list = [
      { label: 'Domain name resolves', ok: reason !== 'dns_failed', detail: network?.ip ?? null },
    ];
    if (reason !== 'dns_failed') {
      list.push({ label: 'On the public internet', ok: reason !== 'non_public_address', detail: null });
    }
    if (reason === 'unreachable') {
      list.push({ label: 'A web server answers', ok: false, detail: null });
    }
    return list;
  });
}
