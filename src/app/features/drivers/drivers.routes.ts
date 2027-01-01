import { Routes } from '@angular/router';
import type { DriverList } from './driver-list/driver-list';

export const DRIVERS_ROUTES: Routes = [
  {
    path: '',
    title: 'Conductores · Combustibles',
    loadComponent: () => import('./driver-list/driver-list').then((m) => m.DriverList),
    canDeactivate: [(component: DriverList) => component.canLeave()],
  },
  {
    path: 'new',
    title: 'Agregar conductor · Combustibles',
    loadComponent: () => import('./driver-form/driver-form').then((m) => m.DriverForm),
  },
  {
    path: ':id',
    title: 'Vehículo y tarjeta · Combustibles',
    loadComponent: () =>
      import('./driver-vehicle-form/driver-vehicle-form').then((m) => m.DriverVehicleForm),
  },
];
