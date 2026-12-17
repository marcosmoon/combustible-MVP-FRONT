import { HttpErrorResponse } from '@angular/common/http';
import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { PagedResponse } from '../../../shared/models/paged-response';
import { Location, LocationQuery, SetLocationStatusRequest } from '../location.model';
import { LocationsService } from '../locations.service';
import { LocationList } from './location-list';

registerLocaleData(localeEsMx);

function location(overrides: Partial<Location> = {}): Location {
  return {
    id: 'l1',
    name: 'Planta Norte',
    state: 'Nuevo León',
    municipality: 'Apodaca',
    address: null,
    active: true,
    ...overrides,
  };
}

function page(items: Location[]): PagedResponse<Location> {
  return { items, page: 1, pageSize: 20, total: items.length };
}

describe('LocationList', () => {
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
    list: (q: LocationQuery) => Observable<PagedResponse<Location>>,
    setStatus: (id: string, request: SetLocationStatusRequest) => Observable<Location> = () =>
      of(location()),
  ) {
    const service = { list: vi.fn(list), setStatus: vi.fn(setStatus) };
    TestBed.configureTestingModule({
      imports: [LocationList],
      providers: [provideRouter([]), { provide: LocationsService, useValue: service }],
    });
    const fixture = TestBed.createComponent(LocationList);
    return { fixture, el: fixture.nativeElement as HTMLElement, service };
  }

  function buttonNamed(root: ParentNode, selector: string, label: string): HTMLButtonElement {
    return [...root.querySelectorAll<HTMLButtonElement>(selector)].find(
      (button) => button.textContent?.trim() === label,
    )!;
  }

  it('renders the locations with a dash for missing values', async () => {
    const { fixture, el } = setup(() => of(page([location()])));
    await fixture.whenStable();

    const cells = [...el.querySelectorAll('tbody tr td')].map((td) => td.textContent?.trim());
    expect(cells.slice(0, 5)).toEqual(['Planta Norte', 'Nuevo León', 'Apodaca', '—', 'Activa']);
    expect(el.querySelector('tbody app-status-badge')?.textContent).toContain('Activa');
    expect(el.querySelector('a[href="/locations/new"]')?.textContent).toContain('Nueva ubicación');
    const headers = [...el.querySelectorAll('thead th')].map((th) => th.textContent?.trim());
    expect(headers.slice(0, 5)).toEqual([
      'Nombre',
      'Estado',
      'Municipio',
      'Dirección',
      'Situación',
    ]);
  });

  it('searches after the debounce, going back to the first page', async () => {
    const { fixture, el, service } = setup(() => of(page([location()])));
    await fixture.whenStable();

    const input = el.querySelector<HTMLInputElement>('#filter-search')!;
    input.value = ' norte ';
    input.dispatchEvent(new Event('input'));
    await new Promise((resolve) => setTimeout(resolve, 400));
    await fixture.whenStable();

    expect(service.list).toHaveBeenLastCalledWith({ search: 'norte', page: 1, pageSize: 20 });
  });

  it('navigates to the edit page', async () => {
    const { fixture, el } = setup(() => of(page([location()])));
    await fixture.whenStable();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    buttonNamed(el, 'tbody button', 'Editar').click();

    expect(navigate).toHaveBeenCalledWith(['/locations', 'l1']);
  });

  it('deactivates a location after the confirmation', async () => {
    const { fixture, el, service } = setup(() => of(page([location()])));
    await fixture.whenStable();

    buttonNamed(el, 'tbody button', 'Dar de baja').click();
    await fixture.whenStable();
    expect(el.querySelector('dialog')?.open).toBe(true);
    buttonNamed(el, 'dialog button', 'Dar de baja').click();
    await fixture.whenStable();

    expect(service.setStatus).toHaveBeenCalledWith('l1', { active: false });
  });

  it('offers to reactivate a deactivated location', async () => {
    const { fixture, el, service } = setup(() => of(page([location({ active: false })])));
    await fixture.whenStable();

    expect(el.querySelector('tbody tr')?.textContent).toContain('Baja');
    const labels = [...el.querySelectorAll<HTMLButtonElement>('tbody button')].map((button) =>
      button.textContent?.trim(),
    );
    expect(labels).toEqual(['Editar', 'Reactivar']);

    buttonNamed(el, 'tbody button', 'Reactivar').click();
    await fixture.whenStable();

    expect(service.setStatus).toHaveBeenCalledWith('l1', { active: true });
  });

  it('shows the API detail when the status change fails', async () => {
    const detail = 'No se puede dar de baja la ubicación.';
    const { fixture, el } = setup(
      () => of(page([location()])),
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
