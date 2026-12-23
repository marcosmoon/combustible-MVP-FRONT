import { Routes } from '@angular/router';

export const ROUTES_ROUTES: Routes = [
  {
    path: '',
    title: 'Rutas · Combustibles',
    loadComponent: () => import('./route-list/route-list').then((m) => m.RouteList),
  },
  {
    path: 'new',
    title: 'Nueva ruta · Combustibles',
    loadComponent: () => import('./route-form/route-form').then((m) => m.RouteForm),
  },
  {
    path: ':id',
    title: 'Editar ruta · Combustibles',
    loadComponent: () => import('./route-form/route-form').then((m) => m.RouteForm),
  },
];
