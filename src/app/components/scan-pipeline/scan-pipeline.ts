import { Component } from '@angular/core';

/** What happens on every scan, step by step, ending in the combined verdict. */
@Component({
  selector: 'app-scan-pipeline',
  standalone: true,
  templateUrl: './scan-pipeline.html',
  styleUrl: './scan-pipeline.css',
})
export class ScanPipelineComponent {
  /** The scan pipeline, in the order the API runs it. */
  protected readonly pipeline = [
    {
      icon: 'bi-input-cursor-text',
      title: 'Validate the URL',
      copy: 'Rejects empty or malformed input and parses scheme, subdomains, domain, path and query (RFC 3986).',
      tag: 'Browser + server',
      model: false,
    },
    {
      icon: 'bi-globe2',
      title: 'Check it exists',
      copy: 'A DNS lookup and a headers-only connection check. Nothing is downloaded, and none of it feeds the model.',
      tag: 'Not a model input',
      model: false,
    },
    {
      icon: 'bi-cpu',
      title: 'Run the URL model',
      copy: 'Extracts the 9 lexical features, standardises them and computes the phishing probability.',
      tag: 'Machine learning',
      model: true,
    },
    {
      icon: 'bi-patch-check',
      title: 'Known-site check',
      copy: 'Sites in the Tranco top 50,000 are reported safe, except hosts where anyone can publish pages (site builders, file sharing, shorteners).',
      tag: 'Overrides false alarms',
      model: false,
    },
    {
      icon: 'bi-file-earmark-code',
      title: 'Check the page (deep scan)',
      copy: "Downloads the page's HTML (scripts never run) and applies transparent rules: brand impersonation, password forms that send data elsewhere, pressure tactics and invalid certificates.",
      tag: 'Every scan',
      model: false,
    },
  ];
}
