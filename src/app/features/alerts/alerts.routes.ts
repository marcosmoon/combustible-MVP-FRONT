import { Routes } from '@angular/router';

export const ALERTS_ROUTES: Routes = [
  {
    path: '',
    title: 'Alertas · Combustibles',
    loadComponent: () => import('./alert-list/alert-list').then((m) => m.AlertList),
  },
];
