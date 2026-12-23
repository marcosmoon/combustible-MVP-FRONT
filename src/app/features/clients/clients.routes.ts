import { Routes } from '@angular/router';

export const CLIENTS_ROUTES: Routes = [
  {
    path: '',
    title: 'Clientes · Combustibles',
    loadComponent: () => import('./client-list/client-list').then((m) => m.ClientList),
  },
  {
    path: 'new',
    title: 'Activar cliente · Combustibles',
    loadComponent: () => import('./client-activate/client-activate').then((m) => m.ClientActivate),
  },
  {
    path: ':id/users',
    title: 'Usuarios del cliente · Combustibles',
    loadComponent: () => import('./client-users/client-users').then((m) => m.ClientUsers),
  },
  {
    path: ':id/settings',
    title: 'Parámetros del cliente · Combustibles',
    loadComponent: () =>
      import('./client-settings-form/client-settings-form').then((m) => m.ClientSettingsForm),
  },
];
