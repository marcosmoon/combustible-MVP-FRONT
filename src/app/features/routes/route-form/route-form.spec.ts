import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { FleetRoute } from '../route.model';
import { RoutesService } from '../routes.service';
import { RouteForm } from './route-form';

function route(overrides: Partial<FleetRoute> = {}): FleetRoute {
  return {
    id: 'r1',
    name: 'Norte',
    origin: 'Monterrey',
    destination: 'Saltillo',
    distanceKm: 85,
    active: true,
    ...overrides,
  };
}

describe('RouteForm', () => {
  afterEach(() => vi.restoreAllMocks());

  function setup(options: { id?: string; existing?: FleetRoute } = {}) {
    const service = {
      get: vi.fn(() => of(options.existing ?? route())),
      create: vi.fn(() => of(route())),
      update: vi.fn(() => of(route())),
    };
    TestBed.configureTestingModule({
      imports: [RouteForm],
      providers: [
        provideRouter([]),
        { provide: RoutesService, useValue: service },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap(options.id ? { id: options.id } : {}) },
          },
        },
      ],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(RouteForm);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, service, navigate };
  }

  async function fill(
    fixture: { whenStable(): Promise<void> },
    el: HTMLElement,
    id: string,
    value: string,
  ) {
    const input = el.querySelector(`#${id}`) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function fillAll(fixture: { whenStable(): Promise<void> }, el: HTMLElement) {
    await fixture.whenStable();
    await fill(fixture, el, 'rt-name', 'Norte');
    await fill(fixture, el, 'rt-origin', 'Monterrey');
    await fill(fixture, el, 'rt-destination', 'Saltillo');
    await fill(fixture, el, 'rt-distance', '85.5');
  }

  function submitForm(el: HTMLElement): void {
    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  it('creates a route', async () => {
    const { fixture, el, service, navigate } = setup();
    await fillAll(fixture, el);
    submitForm(el);
    await fixture.whenStable();

    expect(service.create).toHaveBeenCalledWith({
      name: 'Norte',
      origin: 'Monterrey',
      destination: 'Saltillo',
      distanceKm: 85.5,
    });
    expect(navigate).toHaveBeenCalledWith('/routes');
  });

  it('requires every field before sending', async () => {
    const { fixture, el, service } = setup();
    await fixture.whenStable();
    submitForm(el);
    await fixture.whenStable();

    expect(service.create).not.toHaveBeenCalled();
    for (const id of ['rt-name', 'rt-origin', 'rt-destination', 'rt-distance']) {
      expect(el.querySelector(`#${id}`)?.getAttribute('aria-invalid'), id).toBe('true');
    }
  });

  it('rejects a non-positive distance', async () => {
    const { fixture, el, service } = setup();
    await fillAll(fixture, el);
    await fill(fixture, el, 'rt-distance', '0');
    submitForm(el);
    await fixture.whenStable();

    expect(service.create).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Debe ser mayor a 0.');
  });

  it('rejects a distance above the maximum', async () => {
    const { fixture, el, service } = setup();
    await fillAll(fixture, el);
    await fill(fixture, el, 'rt-distance', '100000');
    submitForm(el);
    await fixture.whenStable();

    expect(service.create).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Máximo 99,999.99 km.');
  });

  it('loads and updates an existing route', async () => {
    const { fixture, el, service, navigate } = setup({ id: 'r1' });
    await fixture.whenStable();

    expect((el.querySelector('#rt-name') as HTMLInputElement).value).toBe('Norte');
    expect((el.querySelector('#rt-distance') as HTMLInputElement).value).toBe('85');
    await fill(fixture, el, 'rt-destination', 'Torreón');
    submitForm(el);
    await fixture.whenStable();

    expect(service.update).toHaveBeenCalledWith('r1', {
      name: 'Norte',
      origin: 'Monterrey',
      destination: 'Torreón',
      distanceKm: 85,
    });
    expect(navigate).toHaveBeenCalledWith('/routes');
  });

  it('shows the duplicate name error on the field', async () => {
    const { fixture, el, service } = setup();
    service.create.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { errors: { name: ['Ya existe una ruta con ese nombre en la empresa.'] } },
          }),
      ),
    );
    await fillAll(fixture, el);
    submitForm(el);
    await fixture.whenStable();

    expect(el.textContent).toContain('Ya existe una ruta con ese nombre en la empresa.');
    expect(el.querySelector('#rt-name')?.getAttribute('aria-invalid')).toBe('true');
    expect(el.querySelector('app-api-error-notice')).toBeNull();
  });

  it('shows a generic notice when the save fails unexpectedly', async () => {
    const { fixture, el, service } = setup();
    service.create.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    await fillAll(fixture, el);
    submitForm(el);
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'No se pudo guardar la ruta. Intenta de nuevo.',
    );
  });
});
