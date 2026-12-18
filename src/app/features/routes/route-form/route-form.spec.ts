import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { PagedResponse } from '../../../shared/models/paged-response';
import { Location } from '../../locations/location.model';
import { LocationsService } from '../../locations/locations.service';
import { VehiclesService } from '../../vehicles/vehicles.service';
import { FleetRoute } from '../route.model';
import { RoutesService } from '../routes.service';
import { RouteForm } from './route-form';

function route(overrides: Partial<FleetRoute> = {}): FleetRoute {
  return {
    id: 'r1',
    name: 'Norte',
    originId: 'l1',
    originName: 'Monterrey',
    destinationId: 'l2',
    destinationName: 'Saltillo',
    distanceKm: 85,
    estimatedMinutes: null,
    active: true,
    distanceSource: 'Manual',
    tollAmount: null,
    calculatedAt: null,
    stops: [],
    legs: [],
    ...overrides,
  };
}

function location(id: string, name: string): Location {
  return { id, name, state: null, municipality: null, address: null, active: true };
}

function page(items: Location[]): PagedResponse<Location> {
  return { items, page: 1, pageSize: 100, total: items.length };
}

describe('RouteForm', () => {
  beforeAll(() => {
    // jsdom does not implement the modal methods of <dialog>.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  afterEach(() => vi.restoreAllMocks());

  function setup(
    options: {
      id?: string;
      existing?: FleetRoute;
      catalog?: Location[];
      createLocation?: () => Observable<Location>;
    } = {},
  ) {
    const locations = {
      list: vi.fn(() =>
        of(page(options.catalog ?? [location('l1', 'Monterrey'), location('l2', 'Saltillo')])),
      ),
      create: vi.fn(options.createLocation ?? (() => of(location('l3', 'Torreón')))),
      states: vi.fn(() => of([])),
    };
    const service = {
      get: vi.fn(() => of(options.existing ?? route())),
      create: vi.fn(() => of(route())),
      update: vi.fn(() => of(route())),
      preview: vi.fn(() =>
        of({
          distanceKm: 410,
          minutes: 120,
          tollAmount: null,
          legs: [
            {
              fromName: 'Monterrey',
              toName: 'Saltillo',
              distanceKm: 410,
              minutes: 120,
              tollAmount: null,
              tollSource: 'Unknown' as const,
            },
          ],
          fuel: null,
        }),
      ),
    };
    const vehicles = { list: vi.fn(() => of({ items: [], page: 1, pageSize: 100, total: 0 })) };
    TestBed.configureTestingModule({
      imports: [RouteForm],
      providers: [
        provideRouter([]),
        { provide: RoutesService, useValue: service },
        { provide: LocationsService, useValue: locations },
        { provide: VehiclesService, useValue: vehicles },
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
    return { fixture, el, service, locations, navigate };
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

  async function select(
    fixture: { whenStable(): Promise<void> },
    el: HTMLElement,
    id: string,
    value: string,
  ) {
    const control = el.querySelector(`#${id}`) as HTMLSelectElement;
    control.value = value;
    control.dispatchEvent(new Event('input'));
    control.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  /** New routes are calculated by default; the manual fields need the option off. */
  async function manual(fixture: { whenStable(): Promise<void> }, el: HTMLElement) {
    await fixture.whenStable();
    const box = el.querySelector('#rt-calculate') as HTMLInputElement;
    if (box.checked) {
      box.click();
      await fixture.whenStable();
    }
  }

  async function fillAll(fixture: { whenStable(): Promise<void> }, el: HTMLElement) {
    await manual(fixture, el);
    await fill(fixture, el, 'rt-name', 'Norte');
    await select(fixture, el, 'rt-origin', 'l1');
    await select(fixture, el, 'rt-destination', 'l2');
    await fill(fixture, el, 'rt-distance', '85.5');
  }

  function optionLabels(el: HTMLElement, id: string): string[] {
    return [...el.querySelectorAll(`#${id} option`)].map((o) => o.textContent?.trim() ?? '');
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
      originId: 'l1',
      destinationId: 'l2',
      distanceKm: 85.5,
      estimatedMinutes: null,
    });
    expect(navigate).toHaveBeenCalledWith('/routes');
  });

  it('loads the active locations and sends a null name and the estimate', async () => {
    const { fixture, el, service, locations } = setup();
    await fillAll(fixture, el);
    await fill(fixture, el, 'rt-name', '   ');
    await fill(fixture, el, 'rt-minutes', '90');
    submitForm(el);
    await fixture.whenStable();

    expect(locations.list).toHaveBeenCalledWith({ activeOnly: true, page: 1, pageSize: 100 });
    expect(optionLabels(el, 'rt-origin')).toEqual(['Selecciona…', 'Monterrey', 'Saltillo']);
    expect(el.textContent).toContain('Si lo dejas vacío se llamará «Origen → Destino»');
    expect(service.create).toHaveBeenCalledWith({
      name: null,
      originId: 'l1',
      destinationId: 'l2',
      distanceKm: 85.5,
      estimatedMinutes: 90,
    });
  });

  it('rejects a non-positive or fractional estimate', async () => {
    const { fixture, el, service } = setup();
    await fillAll(fixture, el);
    await fill(fixture, el, 'rt-minutes', '0');
    submitForm(el);
    await fixture.whenStable();
    expect(service.create).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Debe ser un número entero mayor a 0.');

    await fill(fixture, el, 'rt-minutes', '1.5');
    submitForm(el);
    await fixture.whenStable();
    expect(service.create).not.toHaveBeenCalled();
  });

  it('creates a location inline and selects it only for that field', async () => {
    const { fixture, el, locations } = setup();
    await fillAll(fixture, el);

    const buttons = [...el.querySelectorAll<HTMLButtonElement>('.route-form__location button')];
    expect(buttons.map((b) => b.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      'Nueva ubicación de origen',
      'Nueva ubicación de destino',
    ]);
    buttons[1].click();
    await fixture.whenStable();
    expect(el.querySelector('dialog')?.open).toBe(true);
    expect(el.querySelector('form.route-form dialog')).toBeNull();

    await fill(fixture, el, 'nl-name', 'Torreón');
    el.querySelector('dialog form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(locations.create).toHaveBeenCalledWith({
      name: 'Torreón',
      state: null,
      municipality: null,
      address: null,
    });
    expect(el.querySelector('dialog')?.open).toBe(false);
    expect(optionLabels(el, 'rt-origin')).toContain('Torreón');
    expect(optionLabels(el, 'rt-destination')).toContain('Torreón');
    expect((el.querySelector('#rt-destination') as HTMLSelectElement).value).toBe('l3');
    expect((el.querySelector('#rt-origin') as HTMLSelectElement).value).toBe('l1');
  });

  it('keeps the dialog open and shows the server error when the location fails', async () => {
    const { fixture, el } = setup({
      createLocation: () =>
        throwError(
          () =>
            new HttpErrorResponse({
              status: 400,
              error: { errors: { name: ['Ya existe una ubicación con ese nombre.'] } },
            }),
        ),
    });
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('.route-form__location button')?.click();
    await fixture.whenStable();
    await fill(fixture, el, 'nl-name', 'Monterrey');
    el.querySelector('dialog form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(el.querySelector('dialog')?.open).toBe(true);
    expect(el.querySelector('dialog')?.textContent).toContain(
      'Ya existe una ubicación con ese nombre.',
    );
  });

  it('shows the field errors of the origin, destination and estimate from the API', async () => {
    const { fixture, el, service } = setup();
    service.create.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: {
              errors: {
                originId: ['El origen y el destino no pueden ser iguales.'],
                destinationId: ['La ubicación está inactiva.'],
                estimatedMinutes: ['Duración no válida.'],
              },
            },
          }),
      ),
    );
    await fillAll(fixture, el);
    submitForm(el);
    await fixture.whenStable();

    expect(el.textContent).toContain('El origen y el destino no pueden ser iguales.');
    expect(el.textContent).toContain('La ubicación está inactiva.');
    expect(el.textContent).toContain('Duración no válida.');
    expect(el.querySelector('#rt-origin')?.getAttribute('aria-invalid')).toBe('true');
    expect(el.querySelector('app-api-error-notice')).toBeNull();
  });

  it('adds a stop, captures an unknown toll and saves a calculated route', async () => {
    const { fixture, el, service } = setup();
    await fixture.whenStable();
    await select(fixture, el, 'rt-origin', 'l1');
    await select(fixture, el, 'rt-destination', 'l1');
    [...el.querySelectorAll('button')]
      .find((b) => b.textContent?.trim() === 'Añadir parada')
      ?.click();
    await fixture.whenStable();
    await select(fixture, el, 'rt-stop-0', 'l2');
    [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Calcular')?.click();
    await fixture.whenStable();

    expect(service.preview).toHaveBeenCalledWith({
      originId: 'l1',
      destinationId: 'l1',
      stops: [{ locationId: 'l2', overnight: false }],
      vehicleId: null,
    });
    await fill(fixture, el, 'rt-toll-0', '150');
    submitForm(el);
    await fixture.whenStable();

    expect(service.create).toHaveBeenCalledWith({
      name: null,
      originId: 'l1',
      destinationId: 'l1',
      distanceKm: null,
      estimatedMinutes: null,
      stops: [{ locationId: 'l2', overnight: false }],
      calculate: true,
      legTolls: [150],
    });
  });

  it('asks for every place before calling the API', async () => {
    const { fixture, el, service } = setup();
    await fixture.whenStable();
    await select(fixture, el, 'rt-origin', 'l1');
    await select(fixture, el, 'rt-destination', 'l2');
    [...el.querySelectorAll('button')]
      .find((b) => b.textContent?.trim() === 'Añadir parada')
      ?.click();
    await fixture.whenStable();
    [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Calcular')?.click();
    submitForm(el);
    await fixture.whenStable();

    expect(el.textContent).toContain('Elige el origen, el destino y cada parada.');
    expect(service.preview).not.toHaveBeenCalled();
    expect(service.create).not.toHaveBeenCalled();
  });

  it('keeps showing a captured toll after calculating again', async () => {
    const { fixture, el } = setup();
    await fixture.whenStable();
    await select(fixture, el, 'rt-origin', 'l1');
    await select(fixture, el, 'rt-destination', 'l2');
    const calculate = async () => {
      [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Calcular')?.click();
      await fixture.whenStable();
    };
    await calculate();
    await fill(fixture, el, 'rt-toll-0', '150');
    // Changing the vehicle drops the preview.
    el.querySelector('#rt-vehicle')!.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    await calculate();

    expect((el.querySelector('#rt-toll-0') as HTMLInputElement).value).toBe('150');
  });

  it('requires origin, destination and distance but not the name', async () => {
    const { fixture, el, service } = setup();
    await manual(fixture, el);
    submitForm(el);
    await fixture.whenStable();

    expect(service.create).not.toHaveBeenCalled();
    for (const id of ['rt-origin', 'rt-destination', 'rt-distance']) {
      expect(el.querySelector(`#${id}`)?.getAttribute('aria-invalid'), id).toBe('true');
    }
    expect(el.querySelector('#rt-name')?.getAttribute('aria-invalid')).toBe('false');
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

  it('loads and updates an existing route, keeping an inactive saved location as option', async () => {
    const { fixture, el, service, navigate } = setup({
      id: 'r1',
      existing: route({
        originId: 'l9',
        originName: 'Bodega vieja',
        estimatedMinutes: 120,
      }),
    });
    await fixture.whenStable();

    expect((el.querySelector('#rt-name') as HTMLInputElement).value).toBe('Norte');
    expect((el.querySelector('#rt-distance') as HTMLInputElement).value).toBe('85');
    expect((el.querySelector('#rt-minutes') as HTMLInputElement).value).toBe('120');
    expect(optionLabels(el, 'rt-origin')).toContain('Bodega vieja');
    expect((el.querySelector('#rt-origin') as HTMLSelectElement).value).toBe('l9');
    await select(fixture, el, 'rt-destination', 'l1');
    submitForm(el);
    await fixture.whenStable();

    expect(service.update).toHaveBeenCalledWith('r1', {
      name: 'Norte',
      originId: 'l9',
      destinationId: 'l1',
      distanceKm: 85,
      estimatedMinutes: 120,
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
