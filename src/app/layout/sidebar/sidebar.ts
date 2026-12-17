import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SessionService } from '../../core/auth/session.service';
import { SelectedCompanyService } from '../../core/selected-company/selected-company.service';

export interface NavItem {
  label: string;
  route: string;
  icon?: string;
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
      { label: 'Panel', route: '/', scope: 'company', exact: true },
      { label: 'Alertas', route: '/alerts', scope: 'company' },
    ],
  },
  {
    title: 'Catálogos',
    items: [
      { label: 'Estaciones', route: '/stations-and-prices/stations', scope: 'global' },
      {
        label: 'Precios de referencia',
        route: '/stations-and-prices/reference-prices',
        scope: 'global',
      },
      { label: 'Entidades federativas', route: '/stations-and-prices/states', scope: 'global' },
      { label: 'Catálogo CONUEE', route: '/vehicle-reference/conuee-catalog', scope: 'global' },
      { label: 'Modelos de vehículo', route: '/vehicle-reference/vehicle-models', scope: 'global' },
    ],
  },
  {
    title: 'Flota',
    items: [
      { label: 'Vehículos', route: '/vehicles', scope: 'company', exact: true },
      { label: 'Rendimiento', route: '/vehicles/performance', scope: 'company' },
      { label: 'Conductores', route: '/drivers', scope: 'company' },
      { label: 'Rutas', route: '/routes', scope: 'company' },
      { label: 'Ubicaciones', route: '/locations', scope: 'company' },
      { label: 'Cargas', route: '/fuel-loads', scope: 'company' },
    ],
  },
  {
    title: 'Fuentes',
    items: [{ label: 'Fuentes externas', route: '/external-sources', scope: 'global' }],
  },
  {
    title: 'Administración',
    items: [
      { label: 'Clientes', route: '/clients', superadminOnly: true, scope: 'global' },
      { label: 'Reglas', route: '/rules', scope: 'company' },
      {
        label: 'Periodos de reportes',
        route: '/report-periods',
        superadminOnly: true,
        scope: 'company',
      },
    ],
  },
];

@Component({
  imports: [RouterLink, RouterLinkActive],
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
