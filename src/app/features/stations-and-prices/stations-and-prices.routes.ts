import { Routes } from '@angular/router';

export const STATIONS_AND_PRICES_ROUTES: Routes = [
  {
    path: 'states',
    loadComponent: () => import('./states/state-list/state-list').then((m) => m.StateList),
  },
];
