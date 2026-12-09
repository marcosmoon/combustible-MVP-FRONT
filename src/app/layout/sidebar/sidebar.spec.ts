import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideFakeSession } from '../../core/auth/session.testing';
import { Sidebar } from './sidebar';

@Component({ template: '' })
class Dummy {}

describe('Sidebar', () => {
  async function setup(superadmin = true) {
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
