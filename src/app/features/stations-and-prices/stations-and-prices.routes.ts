import { Routes } from '@angular/router';

export const STATIONS_AND_PRICES_ROUTES: Routes = [
  {
    path: 'stations',
    title: 'Estaciones · Combustibles',
    loadComponent: () => import('./stations/station-list/station-list').then((m) => m.StationList),
  },
  {
    path: 'stations/new',
    title: 'Nueva estación · Combustibles',
    loadComponent: () => import('./stations/station-form/station-form').then((m) => m.StationForm),
  },
  {
    path: 'stations/:id',
    title: 'Estación · Combustibles',
    loadComponent: () =>
      import('./stations/station-detail/station-detail').then((m) => m.StationDetail),
  },
  {
    path: 'reference-prices',
    title: 'Precios de referencia · Combustibles',
    loadComponent: () =>
      import('./reference-prices/reference-price-list/reference-price-list').then(
        (m) => m.ReferencePriceList,
      ),
  },
  {
    path: 'states',
    title: 'Entidades federativas · Combustibles',
    loadComponent: () => import('./states/state-list/state-list').then((m) => m.StateList),
  },
];
