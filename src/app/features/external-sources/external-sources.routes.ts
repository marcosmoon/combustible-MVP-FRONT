import { Routes } from '@angular/router';

export const EXTERNAL_SOURCES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./source-list/source-list').then((m) => m.SourceList),
  },
];
