import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LogoMarkComponent } from '../../shared/components/logo-mark/logo-mark';

interface FooterLink {
  label: string;
  route?: string;
  href?: string;
  /** For use-case links: which tab to open on the home page. */
  useCase?: string;
}

const REPO_URL = 'https://github.com/celestial-beinq/Phish-Guard';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink, LogoMarkComponent],
  templateUrl: './footer.html',
  styleUrl: './footer.css',
})
export class FooterComponent {
  protected readonly year = new Date().getFullYear();
  protected readonly repoUrl = REPO_URL;

  protected readonly product: readonly FooterLink[] = [
    { label: 'URL scanner', route: '/' },
    { label: 'Scan history', route: '/history' },
    { label: 'Spot the Phish quiz', route: '/quiz' },
    { label: 'Methodology', route: '/how-it-works' },
  ];

  protected readonly useCases: readonly FooterLink[] = [
    { label: 'For individuals', useCase: 'individuals' },
    { label: 'For students & staff', useCase: 'students' },
    { label: 'For small businesses', useCase: 'business' },
    { label: 'For IT & security', useCase: 'security' },
  ];

  protected readonly resources: readonly FooterLink[] = [
    { label: 'Source code', href: REPO_URL },
    { label: 'Project README', href: `${REPO_URL}#readme` },
    { label: 'Architecture notes', href: `${REPO_URL}/blob/main/docs/ARCHITECTURE.md` },
    {
      label: 'PhiUSIIL dataset',
      href: 'https://archive.ics.uci.edu/dataset/967/phiusiil+phishing+url+dataset',
    },
  ];

  protected readonly privacy: readonly string[] = [
    'URL-only analysis',
    'Pages downloaded only on deep scan',
    'History stays in your browser',
    'IP country lookup via ip-api.com',
  ];

  protected readonly stats: readonly { value: string; label: string }[] = [
    { value: '90.76%', label: 'Test accuracy' },
    { value: '188,296', label: 'Training URLs' },
    { value: '9', label: 'Lexical signals' },
  ];
}
