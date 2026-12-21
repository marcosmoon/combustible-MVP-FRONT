import { Routes } from '@angular/router';

export const SPEND_REPORT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./spend-report-page/spend-report-page').then((m) => m.SpendReportPage),
  },
];
