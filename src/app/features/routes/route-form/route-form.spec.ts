import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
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
  return {
    id,
    name,
    state: null,
    municipality: null,
    address: null,
    active: true,
    latitude: 25,
    longitude: -100,
  };
}

function page(items: Location[]): PagedResponse<Location> {
  return { items, page: 1, pageSize: 100, total: items.length };
}

describe('RouteForm', () => {
  afterEach(() => vi.restoreAllMocks());

  function setup(options: { id?: string; existing?: FleetRoute } = {}) {
    const locations = {
      list: vi.fn(() => of(page([location('l1', 'Monterrey'), location('l2', 'Saltillo')]))),
      search: vi.fn(() =>
        of([{ placeId: 'p1', name: 'Torreón', address: 'Coah.', latitude: 25.5, longitude: -103 }]),
      ),
      fromPlace: vi.fn(() => of(location('l3', 'Torreón'))),
    };
    const service = {
      get: vi.fn(() => of(options.existing ?? route())),
      create: vi.fn(() => of(route())),
      update: vi.fn(() => of(route())),
      mapConfig: vi.fn(() => of({ browserKey: null })),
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
          stations: [
            {
              id: 's1',
              name: 'Gasolinera Sur',
              latitude: 25,
              longitude: -100,
              km: 12,
              price: 23.5,
            },
          ],
        }),
      ),
    };
    const sortStops = vi.fn(() => of({ stopIds: ['l2', 'l1'] }));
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
    const way = (distanceKm: number) => ({
      fromName: 'Monterrey',
      toName: 'Saltillo',
      distanceKm,
      minutes: 120,
      tollAmount: 0,
      tollSource: 'Provider' as const,
    });
    const alternatives = vi.fn(() => of([way(410), way(480)]));
    Object.assign(service, { sortStops, alternatives });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(RouteForm);
    const el = fixture.nativeElement as HTMLElement;
    const stable = () => fixture.whenStable();
    const input = (id: string) => el.querySelector(`#${id}`) as HTMLInputElement;
    const click = async (selector: string, text: string) => {
      [...el.querySelectorAll<HTMLElement>(selector)]
        .find((node) => node.textContent?.includes(text))!
        .click();
      await stable();
    };
    const fill = async (id: string, value: string) => {
      input(id).value = value;
      input(id).dispatchEvent(new Event('input'));
      await stable();
    };
    const pick = async (index: number, name: string) => {
      input(`rt-point-${index}`).dispatchEvent(new Event('focus'));
      await stable();
      await click('[data-saved]', name);
    };
    const save = async () => {
      el.querySelector('form')!.dispatchEvent(new Event('submit'));
      await stable();
    };
    return {
      el,
      service,
      sortStops,
      alternatives,
      locations,
      navigate,
      stable,
      input,
      click,
      fill,
      pick,
      save,
    };
  }

  it('calculates as soon as every point is chosen and saves the route', async () => {
    const t = setup();
    await t.stable();
    await t.pick(0, 'Monterrey');
    expect(t.service.preview).not.toHaveBeenCalled();
    await t.pick(1, 'Saltillo');

    expect(t.service.preview).toHaveBeenCalledWith({
      originId: 'l1',
      destinationId: 'l2',
      stops: [],
      vehicleId: null,
    });
    expect(t.el.textContent).toContain('410 km');
    expect(t.el.textContent).toContain('Gasolinera Sur');
    await t.fill('rt-toll-0', '150');
    await t.save();

    expect(t.service.create).toHaveBeenCalledWith({
      name: null,
      originId: 'l1',
      destinationId: 'l2',
      distanceKm: null,
      estimatedMinutes: null,
      calculate: true,
      legTolls: [150],
    });
    expect(t.navigate).toHaveBeenCalledWith('/routes');
  });

  it('recalculates with the alternative chosen for a leg', async () => {
    const t = setup();
    await t.stable();
    await t.pick(0, 'Monterrey');
    await t.pick(1, 'Saltillo');
    await t.click('button', 'Rutas alternas');
    await t.click('button', '480 km');

    expect(t.alternatives).toHaveBeenCalledWith('l1', 'l2');
    expect(t.service.preview).toHaveBeenLastCalledWith(
      expect.objectContaining({ legDistancesKm: [480] }),
    );
    await t.save();

    expect(t.service.create).toHaveBeenCalledWith(
      expect.objectContaining({ legDistancesKm: [480] }),
    );
  });

  it('turns a map result into a location of the route', async () => {
    const t = setup();
    await t.stable();
    await t.fill('rt-point-0', 'Torreón');
    t.input('rt-point-0').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await t.stable();
    await t.click('[data-result]', 'Torreón');

    expect(t.locations.search).toHaveBeenCalledWith('Torreón');
    expect(t.locations.fromPlace).toHaveBeenCalledWith(
      expect.objectContaining({ placeId: 'p1', latitude: 25.5, longitude: -103 }),
    );
    expect(t.input('rt-point-0').value).toBe('Torreón');
  });

  const roundTrip = () =>
    route({
      originId: 'l3',
      originName: 'Arteaga',
      destinationId: 'l3',
      destinationName: 'Arteaga',
      stops: [
        { locationId: 'l1', locationName: 'Monterrey', overnight: false },
        { locationId: 'l2', locationName: 'Saltillo', overnight: true },
      ],
    });
  const names = (input: (id: string) => HTMLInputElement) =>
    [1, 2].map((i) => input(`rt-point-${i}`).value);

  it('reorders the stops without touching the ends', async () => {
    const t = setup({ id: 'r1', existing: roundTrip() });
    await t.stable();
    await t.click('button[aria-label="Bajar Parada 1"]', '↓');

    expect(names(t.input)).toEqual(['Saltillo', 'Monterrey']);
    await t.save();

    expect(t.service.update).toHaveBeenCalledWith(
      'r1',
      expect.objectContaining({
        originId: 'l3',
        destinationId: 'l3',
        stops: [
          { locationId: 'l2', overnight: true },
          { locationId: 'l1', overnight: false },
        ],
      }),
    );
  });

  it('orders the stops by closeness as the API says', async () => {
    const t = setup({ id: 'r1', existing: roundTrip() });
    await t.stable();
    await t.click('button', 'Ordenar por cercanía');

    expect(t.sortStops).toHaveBeenCalledWith('l3', ['l1', 'l2']);
    expect(names(t.input)).toEqual(['Saltillo', 'Monterrey']);
  });

  it('asks for every point before saving', async () => {
    const t = setup();
    await t.stable();
    await t.pick(0, 'Monterrey');
    await t.save();

    expect(t.el.textContent).toContain('Elige el origen, el destino y cada parada.');
    expect(t.service.create).not.toHaveBeenCalled();
  });

  it('requires a distance when it is typed by hand', async () => {
    const t = setup();
    await t.stable();
    await t.pick(0, 'Monterrey');
    await t.pick(1, 'Saltillo');
    t.input('rt-calculate').click();
    await t.stable();
    await t.save();

    expect(t.input('rt-distance').getAttribute('aria-invalid')).toBe('true');
    expect(t.service.create).not.toHaveBeenCalled();
  });

  it('shows the duplicate name error on the field', async () => {
    const t = setup({ id: 'r1' });
    t.service.update.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { errors: { name: ['Ya existe una ruta con ese nombre.'] } },
          }),
      ),
    );
    await t.stable();
    await t.save();

    expect(t.el.textContent).toContain('Ya existe una ruta con ese nombre.');
  });
});
