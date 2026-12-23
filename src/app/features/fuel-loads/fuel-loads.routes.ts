import { Routes } from '@angular/router';

export const FUEL_LOADS_ROUTES: Routes = [
  {
    path: '',
    title: 'Cargas · Combustibles',
    loadComponent: () => import('./fuel-load-list/fuel-load-list').then((m) => m.FuelLoadList),
  },
  {
    path: 'new',
    title: 'Registrar carga · Combustibles',
    loadComponent: () =>
      import('./fuel-load-capture/fuel-load-capture').then((m) => m.FuelLoadCapture),
  },
  {
    path: ':id',
    title: 'Detalle de la carga · Combustibles',
    loadComponent: () =>
      import('./fuel-load-detail/fuel-load-detail').then((m) => m.FuelLoadDetail),
  },
];
