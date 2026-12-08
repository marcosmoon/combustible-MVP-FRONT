import { Routes } from '@angular/router';

export const CLIENTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./client-list/client-list').then((m) => m.ClientList),
  },
  {
    path: 'new',
    loadComponent: () => import('./client-activate/client-activate').then((m) => m.ClientActivate),
  },
];
