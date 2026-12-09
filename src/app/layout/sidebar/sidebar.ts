import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SessionService } from '../../core/auth/session.service';

export interface NavItem {
  label: string;
  route: string;
  icon?: string;
  /** Hidden for dispatchers. Fine-grained permissions come in a later slice. */
  superadminOnly?: boolean;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Catálogos',
    items: [
      { label: 'Estaciones', route: '/stations-and-prices/stations' },
      { label: 'Precios de referencia', route: '/stations-and-prices/reference-prices' },
      { label: 'Entidades federativas', route: '/stations-and-prices/states' },
      { label: 'Catálogo CONUEE', route: '/vehicle-reference/conuee-catalog' },
      { label: 'Modelos de vehículo', route: '/vehicle-reference/vehicle-models' },
    ],
  },
  {
    title: 'Flota',
    items: [
      { label: 'Vehículos', route: '/vehicles' },
      { label: 'Conductores', route: '/drivers' },
    ],
  },
  {
    title: 'Fuentes',
    items: [{ label: 'Fuentes externas', route: '/external-sources' }],
  },
  {
    title: 'Administración',
    items: [
      { label: 'Clientes', route: '/clients', superadminOnly: true },
      { label: 'Reglas', route: '/rules' },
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
  protected readonly sections = computed(() =>
    NAV_SECTIONS.map((section) => ({
      ...section,
      items: section.items.filter((item) => !item.superadminOnly || this.session.isSuperadmin()),
    })).filter((section) => section.items.length > 0),
  );
}
