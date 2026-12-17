import { Routes } from '@angular/router';

export const REPORT_PERIODS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./report-periods-page/report-periods-page').then((m) => m.ReportPeriodsPage),
  },
];
