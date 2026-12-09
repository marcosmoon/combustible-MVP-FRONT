import { Routes } from '@angular/router';

export const DRIVERS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./driver-list/driver-list').then((m) => m.DriverList),
  },
  {
    path: 'new',
    loadComponent: () => import('./driver-form/driver-form').then((m) => m.DriverForm),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./driver-vehicle-form/driver-vehicle-form').then((m) => m.DriverVehicleForm),
  },
];
