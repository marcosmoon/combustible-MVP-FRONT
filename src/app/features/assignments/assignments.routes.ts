import { Routes } from '@angular/router';

export const ASSIGNMENTS_ROUTES: Routes = [
  {
    path: '',
    title: 'Asignación semanal · Combustibles',
    loadComponent: () => import('./assignment-week/assignment-week').then((m) => m.AssignmentWeek),
  },
];
