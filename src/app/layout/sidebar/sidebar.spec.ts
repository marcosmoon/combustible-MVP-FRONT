import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { provideFakeSession } from '../../core/auth/session.testing';
import { SelectedCompanyService } from '../../core/selected-company/selected-company.service';
import { AlertsService } from '../../features/alerts/alerts.service';
import { Sidebar } from './sidebar';

@Component({ template: '' })
class Dummy {}

describe('Sidebar', () => {
  async function setup(superadmin = true, company: string | null = 'c1', openAlerts = 0) {
    const alerts = {
      list: vi.fn(() => of({ items: [], page: 1, pageSize: 1, total: openAlerts })),
      revision: () => 0,
    };
    TestBed.configureTestingModule({
      imports: [Sidebar],
      providers: [
        provideRouter([
          { path: 'stations-and-prices/states', component: Dummy },
          { path: 'vehicle-reference/conuee-catalog', component: Dummy },
          { path: 'external-sources', component: Dummy },
          { path: 'rules', component: Dummy },
          { path: '', pathMatch: 'full', component: Dummy },
          { path: 'vehicles', component: Dummy },
          { path: 'vehicles/performance', component: Dummy },
        ]),
        provideFakeSession({ superadmin }),
        { provide: AlertsService, useValue: alerts },
      ],
    });
    TestBed.inject(SelectedCompanyService).select(company, company && 'PEPSI');
    const fixture = TestBed.createComponent(Sidebar);
    await fixture.whenStable();
    return { fixture, alerts, el: fixture.nativeElement as HTMLElement };
  }

  it('renders the navigation links', async () => {
    const { el } = await setup();
    const links = Array.from(el.querySelectorAll('a')).map((a) => a.textContent?.trim());
    expect(links).toEqual([
      'Panel',
      'Cargas',
      'Alertas',
      'Reporte de gasto',
      'Vehículos',
      'Rendimiento',
      'Conductores',
      'Rutas',
      'Asignación semanal',
      'Rutas realizadas',
      'Ubicaciones',
      'Reglas',
      'Estaciones',
      'Precios de referencia',
      'Entidades federativas',
      'Catálogo CONUEE',
      'Modelos de vehículo',
      'Fuentes externas',
      'Clientes',
      'Periodos de reportes',
      'Bitácora de cambios',
    ]);
  });

  it('hides superadmin-only links from a dispatcher', async () => {
    const { el } = await setup(false);
    const links = Array.from(el.querySelectorAll('a')).map((a) => a.textContent?.trim());
    expect(links).not.toContain('Clientes');
    expect(links).not.toContain('Periodos de reportes');
    expect(links).not.toContain('Bitácora de cambios');
    for (const label of [
      'Estaciones',
      'Precios de referencia',
      'Entidades federativas',
      'Catálogo CONUEE',
      'Modelos de vehículo',
      'Fuentes externas',
    ]) {
      expect(links).not.toContain(label);
    }
    expect(links).toContain('Reglas');
  });

  it('hides client links from a superadmin without a company', async () => {
    const { el } = await setup(true, null);
    const links = Array.from(el.querySelectorAll('a')).map((a) => a.textContent?.trim());
    expect(links).not.toContain('Panel');
    expect(links).not.toContain('Alertas');
    expect(links).not.toContain('Rendimiento');
    expect(links).not.toContain('Vehículos');
    expect(links).not.toContain('Conductores');
    expect(links).not.toContain('Rutas');
    expect(links).not.toContain('Ubicaciones');
    expect(links).not.toContain('Reglas');
    expect(links).toContain('Estaciones');
    expect(links).toContain('Clientes');
    expect(links).toContain('Bitácora de cambios');
  });

  it('keeps client links for a dispatcher without a selected company', async () => {
    const { el } = await setup(false, null);
    const links = Array.from(el.querySelectorAll('a')).map((a) => a.textContent?.trim());
    expect(links).toContain('Conductores');
  });

  it('shows the number of open alerts next to Alertas', async () => {
    const { el, alerts } = await setup(false, null, 3);

    expect(alerts.list).toHaveBeenCalledWith({ status: 'Open', page: 1, pageSize: 1 });
    expect(el.querySelector('a[href="/alerts"] .sidebar__badge')?.textContent).toContain('3');
  });

  it('hides the number when there are no open alerts', async () => {
    const { el } = await setup();

    expect(el.querySelector('.sidebar__badge')).toBeNull();
  });

  it('does not ask for alerts without a company', async () => {
    const { alerts } = await setup(true, null);

    expect(alerts.list).not.toHaveBeenCalled();
  });

  it('marks the link of the current route as active', async () => {
    const { fixture, el } = await setup();
    await TestBed.inject(Router).navigateByUrl('/external-sources');
    await fixture.whenStable();

    const active = el.querySelectorAll('a.active');
    expect(active.length).toBe(1);
    expect(active[0].textContent).toContain('Fuentes externas');
    expect(active[0].getAttribute('aria-current')).toBe('page');
  });

  it('marks the panel as active only on the home page', async () => {
    const { fixture, el } = await setup();
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    expect(el.querySelector('a.active')?.textContent).toContain('Panel');

    await TestBed.inject(Router).navigateByUrl('/external-sources');
    await fixture.whenStable();
    const active = Array.from(el.querySelectorAll('a.active')).map((a) => a.textContent?.trim());
    expect(active).toEqual(['Fuentes externas']);
  });

  it('does not mark the vehicles link on the performance page', async () => {
    const { fixture, el } = await setup();
    await TestBed.inject(Router).navigateByUrl('/vehicles/performance');
    await fixture.whenStable();

    const active = Array.from(el.querySelectorAll('a.active')).map((a) => a.textContent?.trim());
    expect(active).toEqual(['Rendimiento']);
  });
});
