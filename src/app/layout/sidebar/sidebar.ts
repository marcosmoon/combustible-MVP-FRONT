import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { SessionService } from '../../core/auth/session.service';
import { SelectedCompanyService } from '../../core/selected-company/selected-company.service';
import { AlertsService } from '../../features/alerts/alerts.service';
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
  private readonly alerts = inject(AlertsService);

  // New loads raise alerts too, so the count is asked again on every navigation.
  private readonly navigation = toSignal(
    inject(Router).events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.id),
    ),
  );
  private readonly openAlertsResource = rxResource({
    params: () => {
      const companyId = this.selectedCompany.companyId();
      return this.session.isSuperadmin() && companyId === null
        ? undefined
        : { companyId, navigation: this.navigation(), revision: this.alerts.revision() };
    },
    stream: () => this.alerts.list({ status: 'Open', page: 1, pageSize: 1 }),
  });
  // Keeps the number while it reloads; another company starts from nothing.
  protected readonly openAlerts = linkedSignal<
    { companyId: string | null; total: number | undefined },
    number
  >({
    source: () => ({
      companyId: this.selectedCompany.companyId(),
      total: this.openAlertsResource.hasValue() ? this.openAlertsResource.value().total : undefined,
    }),
    computation: (source, previous) =>
      source.total ??
      (previous && previous.source.companyId === source.companyId ? previous.value : 0),
  });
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
