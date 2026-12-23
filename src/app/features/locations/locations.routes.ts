import { Routes } from '@angular/router';

export const LOCATIONS_ROUTES: Routes = [
  {
    path: '',
    title: 'Ubicaciones · Combustibles',
    loadComponent: () => import('./location-list/location-list').then((m) => m.LocationList),
  },
  {
    path: 'new',
    title: 'Nueva ubicación · Combustibles',
    loadComponent: () => import('./location-form/location-form').then((m) => m.LocationForm),
  },
  {
    path: ':id',
    title: 'Editar ubicación · Combustibles',
    loadComponent: () => import('./location-form/location-form').then((m) => m.LocationForm),
  },
];
