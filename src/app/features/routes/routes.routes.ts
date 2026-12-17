import { Routes } from '@angular/router';

export const ROUTES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./route-list/route-list').then((m) => m.RouteList),
  },
  {
    path: 'new',
    loadComponent: () => import('./route-form/route-form').then((m) => m.RouteForm),
  },
  {
    path: ':id',
    loadComponent: () => import('./route-form/route-form').then((m) => m.RouteForm),
  },
];
