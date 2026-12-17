import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideFakeSession } from '../../core/auth/session.testing';
import { SelectedCompanyService } from '../../core/selected-company/selected-company.service';
import { Sidebar } from './sidebar';

@Component({ template: '' })
class Dummy {}

describe('Sidebar', () => {
  async function setup(superadmin = true, company: string | null = 'c1') {
    TestBed.configureTestingModule({
      imports: [Sidebar],
      providers: [
        provideRouter([
          { path: 'stations-and-prices/states', component: Dummy },
          { path: 'vehicle-reference/conuee-catalog', component: Dummy },
          { path: 'external-sources', component: Dummy },
          { path: 'rules', component: Dummy },
        ]),
        provideFakeSession({ superadmin }),
      ],
    });
    TestBed.inject(SelectedCompanyService).select(company, company && 'PEPSI');
    const fixture = TestBed.createComponent(Sidebar);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('renders the navigation links', async () => {
    const { el } = await setup();
    const links = Array.from(el.querySelectorAll('a')).map((a) => a.textContent?.trim());
    expect(links).toEqual([
      'Estaciones',
      'Precios de referencia',
      'Entidades federativas',
      'Catálogo CONUEE',
      'Modelos de vehículo',
      'Vehículos',
      'Conductores',
      'Rutas',
      'Ubicaciones',
      'Cargas',
      'Fuentes externas',
      'Clientes',
      'Reglas',
    ]);
  });

  it('hides superadmin-only links from a dispatcher', async () => {
    const { el } = await setup(false);
    const links = Array.from(el.querySelectorAll('a')).map((a) => a.textContent?.trim());
    expect(links).not.toContain('Clientes');
    expect(links).toContain('Reglas');
  });

  it('hides client links from a superadmin without a company', async () => {
    const { el } = await setup(true, null);
    const links = Array.from(el.querySelectorAll('a')).map((a) => a.textContent?.trim());
    expect(links).not.toContain('Vehículos');
    expect(links).not.toContain('Conductores');
    expect(links).not.toContain('Rutas');
    expect(links).not.toContain('Ubicaciones');
    expect(links).not.toContain('Reglas');
    expect(links).toContain('Estaciones');
    expect(links).toContain('Clientes');
  });

  it('keeps client links for a dispatcher without a selected company', async () => {
    const { el } = await setup(false, null);
    const links = Array.from(el.querySelectorAll('a')).map((a) => a.textContent?.trim());
    expect(links).toContain('Conductores');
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
});
