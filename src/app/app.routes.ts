import { Routes } from '@angular/router';
import { superadminGuard } from './core/auth/superadmin.guard';
import { panelGuard } from './core/guards/panel.guard';
import { companyRequiredGuard } from './core/guards/company-required.guard';

export const routes: Routes = [
  {
    path: 'clients',
    canActivate: [superadminGuard],
    loadChildren: () => import('./features/clients/clients.routes').then((m) => m.CLIENTS_ROUTES),
  },
  {
    path: 'audit-log',
    canActivate: [superadminGuard],
    loadChildren: () =>
      import('./features/audit-log/audit-log.routes').then((m) => m.AUDIT_LOG_ROUTES),
  },
  {
    path: 'stations-and-prices',
    canActivate: [superadminGuard],
    loadChildren: () =>
      import('./features/stations-and-prices/stations-and-prices.routes').then(
        (m) => m.STATIONS_AND_PRICES_ROUTES,
      ),
  },
  {
    path: 'external-sources',
    canActivate: [superadminGuard],
    loadChildren: () =>
      import('./features/external-sources/external-sources.routes').then(
        (m) => m.EXTERNAL_SOURCES_ROUTES,
      ),
  },
  {
    path: 'vehicle-reference',
    canActivate: [superadminGuard],
    loadChildren: () =>
      import('./features/vehicle-reference/vehicle-reference.routes').then(
        (m) => m.VEHICLE_REFERENCE_ROUTES,
      ),
  },
  {
    path: 'vehicles',
    canActivate: [companyRequiredGuard],
    loadChildren: () =>
      import('./features/vehicles/vehicles.routes').then((m) => m.VEHICLES_ROUTES),
  },
  {
    path: 'reports/spend',
    canActivate: [companyRequiredGuard],
    loadChildren: () =>
      import('./features/spend-report/spend-report.routes').then((m) => m.SPEND_REPORT_ROUTES),
  },
  {
    path: 'routes',
    canActivate: [companyRequiredGuard],
    loadChildren: () => import('./features/routes/routes.routes').then((m) => m.ROUTES_ROUTES),
  },
  {
    path: 'assignments',
    canActivate: [companyRequiredGuard],
    loadChildren: () =>
      import('./features/assignments/assignments.routes').then((m) => m.ASSIGNMENTS_ROUTES),
  },
  {
    path: 'trips',
    canActivate: [companyRequiredGuard],
    loadChildren: () => import('./features/trips/trips.routes').then((m) => m.TRIPS_ROUTES),
  },
  {
    path: 'locations',
    canActivate: [companyRequiredGuard],
    loadChildren: () =>
      import('./features/locations/locations.routes').then((m) => m.LOCATIONS_ROUTES),
  },
  {
    path: 'drivers',
    canActivate: [companyRequiredGuard],
    loadChildren: () => import('./features/drivers/drivers.routes').then((m) => m.DRIVERS_ROUTES),
  },
  {
    path: 'fuel-loads',
    canActivate: [companyRequiredGuard],
    loadChildren: () =>
      import('./features/fuel-loads/fuel-loads.routes').then((m) => m.FUEL_LOADS_ROUTES),
  },
  {
    path: 'alerts',
    canActivate: [companyRequiredGuard],
    loadChildren: () => import('./features/alerts/alerts.routes').then((m) => m.ALERTS_ROUTES),
  },
  {
    path: 'rules',
    canActivate: [companyRequiredGuard],
    loadChildren: () => import('./features/rules/rules.routes').then((m) => m.RULES_ROUTES),
  },
  {
    path: 'report-periods',
    canActivate: [superadminGuard, companyRequiredGuard],
    loadChildren: () =>
      import('./features/report-periods/report-periods.routes').then(
        (m) => m.REPORT_PERIODS_ROUTES,
      ),
  },
  {
    path: 'company-required',
    loadComponent: () =>
      import('./features/company-required/company-required').then((m) => m.CompanyRequired),
  },
  {
    path: '',
    pathMatch: 'full',
    canActivate: [panelGuard],
    loadChildren: () =>
      import('./features/dashboard/dashboard.routes').then((m) => m.DASHBOARD_ROUTES),
  },
];
