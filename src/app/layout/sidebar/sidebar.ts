import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SessionService } from '../../core/auth/session.service';
import { SelectedCompanyService } from '../../core/selected-company/selected-company.service';
import { Icon, IconName } from '../../shared/ui/icon/icon';

export interface NavItem {
  label: string;
  route: string;
  icon: IconName;
  /** Hidden for dispatchers. Fine-grained permissions come in a later slice. */
  superadminOnly?: boolean;
  /** `company` items need a selected company when a superadmin operates. */
  scope: 'global' | 'company';
  /** Active only on this exact URL (the panel is `/`, a prefix of every route). */
  exact?: boolean;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Operación',
    items: [
      { label: 'Panel', icon: 'panel', route: '/', scope: 'company', exact: true },
      { label: 'Cargas', icon: 'fuel', route: '/fuel-loads', scope: 'company' },
      { label: 'Alertas', icon: 'alert', route: '/alerts', scope: 'company' },
      { label: 'Reporte de gasto', icon: 'report', route: '/reports/spend', scope: 'company' },
    ],
  },
  {
    title: 'Flota',
    items: [
      { label: 'Vehículos', icon: 'truck', route: '/vehicles', scope: 'company', exact: true },
      { label: 'Rendimiento', icon: 'gauge', route: '/vehicles/performance', scope: 'company' },
      { label: 'Conductores', icon: 'user', route: '/drivers', scope: 'company' },
    ],
  },
  {
    title: 'Planeación',
    items: [
      { label: 'Rutas', icon: 'route', route: '/routes', scope: 'company' },
      { label: 'Asignación semanal', icon: 'calendar', route: '/assignments', scope: 'company' },
      { label: 'Rutas realizadas', icon: 'route', route: '/trips', scope: 'company' },
      { label: 'Ubicaciones', icon: 'pin', route: '/locations', scope: 'company' },
    ],
  },
  {
    title: 'Mi empresa',
    items: [{ label: 'Reglas', icon: 'sliders', route: '/rules', scope: 'company' }],
  },
  {
    title: 'Datos oficiales',
    items: [
      {
        label: 'Estaciones',
        icon: 'fuel',
        route: '/stations-and-prices/stations',
        superadminOnly: true,
        scope: 'global',
      },
      {
        label: 'Precios de referencia',
        icon: 'money',
        route: '/stations-and-prices/reference-prices',
        superadminOnly: true,
        scope: 'global',
      },
      {
        label: 'Entidades federativas',
        icon: 'pin',
        route: '/stations-and-prices/states',
        superadminOnly: true,
        scope: 'global',
      },
      {
        label: 'Catálogo CONUEE',
        icon: 'database',
        route: '/vehicle-reference/conuee-catalog',
        superadminOnly: true,
        scope: 'global',
      },
      {
        label: 'Modelos de vehículo',
        icon: 'truck',
        route: '/vehicle-reference/vehicle-models',
        superadminOnly: true,
        scope: 'global',
      },
      {
        label: 'Fuentes externas',
        icon: 'database',
        route: '/external-sources',
        superadminOnly: true,
        scope: 'global',
      },
    ],
  },
  {
    title: 'Administración',
    items: [
      {
        label: 'Clientes',
        icon: 'building',
        route: '/clients',
        superadminOnly: true,
        scope: 'global',
      },
      {
        label: 'Periodos de reportes',
        icon: 'calendar',
        route: '/report-periods',
        superadminOnly: true,
        scope: 'company',
      },
      {
        label: 'Bitácora de cambios',
        icon: 'report',
        route: '/audit-log',
        superadminOnly: true,
        scope: 'global',
      },
    ],
  },
];

@Component({
  imports: [Icon, RouterLink, RouterLinkActive],
  selector: 'app-sidebar',
  styleUrl: './sidebar.scss',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  readonly open = input(false);
  readonly navigated = output();
  private readonly session = inject(SessionService);
  private readonly selectedCompany = inject(SelectedCompanyService);
  protected readonly sections = computed(() => {
    const isSuperadmin = this.session.isSuperadmin();
    const needsCompany = isSuperadmin && this.selectedCompany.companyId() === null;
    return NAV_SECTIONS.map((section) => ({
      ...section,
      items: section.items.filter(
        (item) =>
          (!item.superadminOnly || isSuperadmin) && !(needsCompany && item.scope === 'company'),
      ),
    })).filter((section) => section.items.length > 0);
  });
}
