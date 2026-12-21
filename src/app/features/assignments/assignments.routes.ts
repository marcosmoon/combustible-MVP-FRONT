import { Routes } from '@angular/router';

export const ASSIGNMENTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./assignment-week/assignment-week').then((m) => m.AssignmentWeek),
  },
];
