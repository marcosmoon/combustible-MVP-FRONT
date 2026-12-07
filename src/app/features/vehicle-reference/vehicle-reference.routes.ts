import { Routes } from '@angular/router';

export const VEHICLE_REFERENCE_ROUTES: Routes = [
  {
    path: 'conuee-catalog',
    loadComponent: () =>
      import('./conuee-catalog-list/conuee-catalog-list').then((m) => m.ConueeCatalogList),
  },
];
