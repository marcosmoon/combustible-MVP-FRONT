import { Routes } from '@angular/router';

export const VEHICLES_ROUTES: Routes = [
  {
    path: '',
    title: 'Vehículos · Combustibles',
    loadComponent: () => import('./vehicle-list/vehicle-list').then((m) => m.VehicleList),
  },
  {
    path: 'new',
    title: 'Nuevo vehículo · Combustibles',
    loadComponent: () => import('./vehicle-form/vehicle-form').then((m) => m.VehicleForm),
  },
  {
    path: 'performance',
    title: 'Rendimiento · Combustibles',
    loadComponent: () =>
      import('./vehicle-performance/vehicle-performance').then((m) => m.VehiclePerformancePage),
  },
  {
    path: ':id',
    title: 'Editar vehículo · Combustibles',
    loadComponent: () => import('./vehicle-form/vehicle-form').then((m) => m.VehicleForm),
  },
];
