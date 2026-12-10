import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'PhishGuard | URL Scanner',
    loadComponent: () => import('./pages/home/home').then((m) => m.HomePageComponent),
  },
  {
    path: 'analytics',
    title: 'PhishGuard | Model & Evaluation',
    loadComponent: () =>
      import('./pages/model-analytics/model-analytics').then((m) => m.ModelAnalyticsPageComponent),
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
