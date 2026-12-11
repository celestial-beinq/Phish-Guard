import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'PhishGuard | URL Scanner',
    loadComponent: () => import('./pages/home/home').then((m) => m.HomePageComponent),
  },
  {
    path: 'quiz',
    title: 'PhishGuard | Spot the Phish',
    loadComponent: () =>
      import('./pages/spot-the-phish/spot-the-phish').then((m) => m.SpotThePhishPageComponent),
  },
  {
    // The evaluation results now live in the "How well it performs" section of How it works.
    path: 'analytics',
    redirectTo: 'how-it-works',
  },
  {
    path: 'how-it-works',
    title: 'PhishGuard | Methodology',
    loadComponent: () =>
      import('./pages/how-it-works/how-it-works').then((m) => m.HowItWorksPageComponent),
  },
  {
    path: 'fraud-in-nigeria',
    title: 'PhishGuard | Fraud in Nigeria',
    loadComponent: () =>
      import('./pages/fraud-in-nigeria/fraud-in-nigeria').then(
        (m) => m.FraudInNigeriaPageComponent,
      ),
  },
  {
    path: 'history',
    title: 'PhishGuard | Scan History',
    loadComponent: () =>
      import('./pages/scan-history/scan-history').then((m) => m.ScanHistoryPageComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
