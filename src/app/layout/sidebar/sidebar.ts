import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface NavItem {
  label: string;
  route: string;
  icon?: string;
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
    title: 'Fuentes',
    items: [{ label: 'Fuentes externas', route: '/external-sources' }],
  },
  {
    title: 'Administración',
    items: [
      { label: 'Clientes', route: '/clients' },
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
  protected readonly sections = NAV_SECTIONS;
}
