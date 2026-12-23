import { Routes } from '@angular/router';

export const RULES_ROUTES: Routes = [
  {
    path: '',
    title: 'Reglas · Combustibles',
    loadComponent: () => import('./rules-page/rules-page').then((m) => m.RulesPage),
  },
];
