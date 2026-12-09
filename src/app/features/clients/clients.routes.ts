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
  {
    path: ':id/settings',
    loadComponent: () =>
      import('./client-settings-form/client-settings-form').then((m) => m.ClientSettingsForm),
  },
];
