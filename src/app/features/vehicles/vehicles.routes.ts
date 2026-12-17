import { Routes } from '@angular/router';

export const VEHICLES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./vehicle-list/vehicle-list').then((m) => m.VehicleList),
  },
  {
    path: 'new',
    loadComponent: () => import('./vehicle-form/vehicle-form').then((m) => m.VehicleForm),
  },
  {
    path: 'performance',
    loadComponent: () =>
      import('./vehicle-performance/vehicle-performance').then((m) => m.VehiclePerformancePage),
  },
  {
    path: ':id',
    loadComponent: () => import('./vehicle-form/vehicle-form').then((m) => m.VehicleForm),
  },
];
