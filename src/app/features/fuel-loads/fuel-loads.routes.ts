import { Routes } from '@angular/router';

export const FUEL_LOADS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./fuel-load-list/fuel-load-list').then((m) => m.FuelLoadList),
  },
  {
    path: 'new',
    loadComponent: () =>
      import('./fuel-load-capture/fuel-load-capture').then((m) => m.FuelLoadCapture),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./fuel-load-detail/fuel-load-detail').then((m) => m.FuelLoadDetail),
  },
];
