import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'stations-and-prices',
    loadChildren: () =>
      import('./features/stations-and-prices/stations-and-prices.routes').then(
        (m) => m.STATIONS_AND_PRICES_ROUTES,
      ),
  },
  { path: '', pathMatch: 'full', redirectTo: 'stations-and-prices/states' },
];
