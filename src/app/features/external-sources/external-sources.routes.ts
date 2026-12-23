import { Routes } from '@angular/router';

export const EXTERNAL_SOURCES_ROUTES: Routes = [
  {
    path: '',
    title: 'Fuentes externas · Combustibles',
    loadComponent: () => import('./source-list/source-list').then((m) => m.SourceList),
  },
];
