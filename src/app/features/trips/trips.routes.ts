import { Routes } from '@angular/router';

export const TRIPS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./trip-list/trip-list').then((m) => m.TripList),
  },
];
