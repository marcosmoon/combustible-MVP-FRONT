import { Routes } from '@angular/router';

export const STATIONS_AND_PRICES_ROUTES: Routes = [
  {
    path: 'stations',
    loadComponent: () => import('./stations/station-list/station-list').then((m) => m.StationList),
  },
  {
    path: 'stations/new',
    loadComponent: () => import('./stations/station-form/station-form').then((m) => m.StationForm),
  },
  {
    path: 'stations/:id',
    loadComponent: () =>
      import('./stations/station-detail/station-detail').then((m) => m.StationDetail),
  },
  {
    path: 'reference-prices',
    loadComponent: () =>
      import('./reference-prices/reference-price-list/reference-price-list').then(
        (m) => m.ReferencePriceList,
      ),
  },
  {
    path: 'states',
    loadComponent: () => import('./states/state-list/state-list').then((m) => m.StateList),
  },
];
