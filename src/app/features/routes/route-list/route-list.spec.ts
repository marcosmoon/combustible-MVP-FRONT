import { HttpErrorResponse } from '@angular/common/http';
import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { PagedResponse } from '../../../shared/models/paged-response';
import { FleetRoute, RouteQuery, SetRouteStatusRequest } from '../route.model';
import { RoutesService } from '../routes.service';
import { RouteList } from './route-list';

registerLocaleData(localeEsMx);

function route(overrides: Partial<FleetRoute> = {}): FleetRoute {
  return {
    id: 'r1',
    name: 'Norte',
    originId: 'l1',
    originName: 'Monterrey',
    destinationId: 'l2',
    destinationName: 'Saltillo',
    distanceKm: 1234.5,
    estimatedMinutes: 135,
    active: true,
    distanceSource: 'Manual',
    tollAmount: null,
    calculatedAt: null,
    stops: [],
    legs: [],
    ...overrides,
  };
}

function page(items: FleetRoute[]): PagedResponse<FleetRoute> {
  return { items, page: 1, pageSize: 20, total: items.length };
}

describe('RouteList', () => {
  beforeAll(() => {
    // jsdom does not implement the modal methods of <dialog>.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  function setup(
    list: (q: RouteQuery) => Observable<PagedResponse<FleetRoute>>,
    setStatus: (id: string, request: SetRouteStatusRequest) => Observable<FleetRoute> = () =>
      of(route()),
  ) {
    const service = { list: vi.fn(list), setStatus: vi.fn(setStatus) };
    TestBed.configureTestingModule({
      imports: [RouteList],
      providers: [provideRouter([]), { provide: RoutesService, useValue: service }],
    });
    const fixture = TestBed.createComponent(RouteList);
    return { fixture, el: fixture.nativeElement as HTMLElement, service };
  }

  function buttonNamed(root: ParentNode, selector: string, label: string): HTMLButtonElement {
    return [...root.querySelectorAll<HTMLButtonElement>(selector)].find(
      (button) => button.textContent?.trim() === label,
    )!;
  }

  it('renders the routes with the distance in es-MX format', async () => {
    const { fixture, el } = setup(() => of(page([route()])));
    await fixture.whenStable();

    const row = el.querySelector('tbody tr');
    expect(row?.textContent).toContain('Norte');
    expect(row?.textContent).toContain('Monterrey');
    expect(row?.textContent).toContain('Saltillo');
    expect(row?.textContent).toContain('1,234.50');
    expect(row?.textContent).toContain('2h 15m');
    expect(row?.textContent).toContain('Activa');
    expect(el.querySelector('a[href="/routes/new"]')?.textContent).toContain('Nueva ruta');
    expect(el.querySelector('thead')?.textContent).toContain('Distancia (km)');
    expect(el.querySelector('thead')?.textContent).toContain('Duración');
  });

  it('formats short durations in minutes and shows a dash without an estimate', async () => {
    const { fixture, el } = setup(() =>
      of(
        page([
          route({ id: 'r1', estimatedMinutes: 45 }),
          route({ id: 'r2', estimatedMinutes: null }),
          route({ id: 'r3', estimatedMinutes: 120 }),
        ]),
      ),
    );
    await fixture.whenStable();

    const durations = [...el.querySelectorAll('tbody tr')].map((row) =>
      row.querySelectorAll('td')[4].textContent?.trim(),
    );
    expect(durations).toEqual(['45 min', '—', '2h 0m']);
  });

  it('searches after the debounce, going back to the first page', async () => {
    const { fixture, el, service } = setup(() => of(page([route()])));
    await fixture.whenStable();

    const input = el.querySelector<HTMLInputElement>('#filter-search')!;
    input.value = ' norte ';
    input.dispatchEvent(new Event('input'));
    await new Promise((resolve) => setTimeout(resolve, 400));
    await fixture.whenStable();

    expect(service.list).toHaveBeenLastCalledWith({ search: 'norte', page: 1, pageSize: 20 });
  });

  it('navigates to the edit page', async () => {
    const { fixture, el } = setup(() => of(page([route()])));
    await fixture.whenStable();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    buttonNamed(el, 'tbody button', 'Editar').click();

    expect(navigate).toHaveBeenCalledWith(['/routes', 'r1']);
  });

  it('deactivates a route after the confirmation', async () => {
    const { fixture, el, service } = setup(() => of(page([route()])));
    await fixture.whenStable();

    buttonNamed(el, 'tbody button', 'Dar de baja').click();
    await fixture.whenStable();
    expect(el.querySelector('dialog')?.open).toBe(true);
    buttonNamed(el, 'dialog button', 'Dar de baja').click();
    await fixture.whenStable();

    expect(service.setStatus).toHaveBeenCalledWith('r1', { active: false });
  });

  it('offers to reactivate a deactivated route', async () => {
    const { fixture, el, service } = setup(() => of(page([route({ active: false })])));
    await fixture.whenStable();

    expect(el.querySelector('tbody tr')?.textContent).toContain('Baja');
    const labels = [...el.querySelectorAll<HTMLButtonElement>('tbody button')].map((button) =>
      button.textContent?.trim(),
    );
    expect(labels).toEqual(['Editar', 'Reactivar']);

    buttonNamed(el, 'tbody button', 'Reactivar').click();
    await fixture.whenStable();

    expect(service.setStatus).toHaveBeenCalledWith('r1', { active: true });
  });

  it('shows the API detail when the status change fails', async () => {
    const detail = 'No se puede dar de baja la ruta.';
    const { fixture, el } = setup(
      () => of(page([route()])),
      () => throwError(() => new HttpErrorResponse({ status: 400, error: { detail } })),
    );
    await fixture.whenStable();

    buttonNamed(el, 'tbody button', 'Dar de baja').click();
    await fixture.whenStable();
    buttonNamed(el, 'dialog button', 'Dar de baja').click();
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(detail);
  });

  it('shows the error notice when the request fails', async () => {
    const { fixture, el } = setup(() => throwError(() => new Error('boom')));
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')).not.toBeNull();
  });
});
