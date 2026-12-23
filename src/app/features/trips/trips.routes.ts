import { Routes } from '@angular/router';

export const TRIPS_ROUTES: Routes = [
  {
    path: '',
    title: 'Rutas realizadas · Combustibles',
    loadComponent: () => import('./trip-list/trip-list').then((m) => m.TripList),
  },
];
