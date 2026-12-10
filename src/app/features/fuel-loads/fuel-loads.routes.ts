import { Routes } from '@angular/router';

export const FUEL_LOADS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./fuel-load-capture/fuel-load-capture').then((m) => m.FuelLoadCapture),
  },
];
