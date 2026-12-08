import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { FuelStation, Paged, StationQuery } from '../station.model';
import { StationsService } from '../stations.service';
import { StationList } from './station-list';

const station: FuelStation = {
  id: 's1',
  placeId: '2039',
  creId: 'PL/658/EXP/ES/2015',
  name: 'ESTACION HIPODROMO',
  latitude: 32.47641,
  longitude: -116.9214,
  stateId: 'st-bc',
  stateName: 'Baja California',
  municipalityId: 'm-tij',
  municipalityName: 'Tijuana',
  zoneName: 'Baja California',
  origin: 'Cne',
};

function page(items: FuelStation[], total = items.length): Paged<FuelStation> {
  return { items, page: 1, pageSize: 20, total };
}

describe('StationList', () => {
  afterEach(() => vi.useRealTimers());

  function setup(list: (query: StationQuery) => Observable<Paged<FuelStation>>) {
    const service = { list: vi.fn(list) };
    TestBed.configureTestingModule({
      imports: [StationList],
      providers: [provideRouter([]), { provide: StationsService, useValue: service }],
    });
    const fixture = TestBed.createComponent(StationList);
    return { fixture, el: fixture.nativeElement as HTMLElement, service };
  }

  it('renders the stations with their state, zone and origin, and opens their detail', async () => {
    const { fixture, el } = setup(() => of(page([station])));
    await fixture.whenStable();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    const row = el.querySelector('tbody tr');
    expect(row?.textContent).toContain('ESTACION HIPODROMO');
    expect(row?.textContent).toContain('Baja California');
    expect(row?.textContent).toContain('Tijuana');
    expect(row?.textContent).toContain('CNE');
    expect(el.querySelector('thead')?.textContent).toContain('Estado');
    expect(el.querySelector('thead')?.textContent).toContain('Zona');
    expect(el.querySelector('a[href="/stations-and-prices/stations/new"]')?.textContent).toContain(
      'Nueva estación',
    );

    el.querySelector<HTMLButtonElement>('tbody button')?.click();

    expect(navigate).toHaveBeenCalledWith(['/stations-and-prices/stations', 's1']);
  });

  it('shows Sin zona and a dash for a station without location', async () => {
    const { fixture, el } = setup(() =>
      of(
        page([
          {
            ...station,
            latitude: null,
            longitude: null,
            stateId: null,
            stateName: null,
            municipalityId: null,
            municipalityName: null,
            zoneName: null,
          },
        ]),
      ),
    );
    await fixture.whenStable();

    const row = el.querySelector('tbody tr');
    expect(row?.textContent).toContain('Sin zona');
    expect(row?.textContent).toContain('—');
    expect(row?.textContent).not.toContain('null');
  });

  it('filters stations without zone and resets the page', async () => {
    const { fixture, el, service } = setup(() => of(page([station], 45)));
    await fixture.whenStable();

    el.querySelector<HTMLButtonElement>('.pagination button:last-child')?.click();
    await fixture.whenStable();
    expect(service.list.mock.calls.at(-1)?.[0]).toMatchObject({ page: 2 });

    el.querySelector<HTMLInputElement>('input[type=checkbox]')?.click();
    await fixture.whenStable();

    expect(service.list.mock.calls.at(-1)?.[0]).toMatchObject({ withoutZone: true, page: 1 });
  });

  it('explains why the table is empty when a filter is active', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    const { fixture, el } = setup(() => of(page([])));
    await fixture.whenStable();
    expect(el.textContent).toContain('No hay estaciones. Sincroniza');

    el.querySelector<HTMLInputElement>('input[type=checkbox]')?.click();
    await fixture.whenStable();
    expect(el.textContent).toContain('No hay estaciones sin zona.');

    el.querySelector<HTMLInputElement>('input[type=checkbox]')?.click();
    const search = el.querySelector<HTMLInputElement>('#station-search');
    if (search) {
      search.value = 'sin coincidencias';
      search.dispatchEvent(new Event('input'));
    }
    vi.advanceTimersByTime(300);
    await fixture.whenStable();
    expect(el.textContent).toContain('No hay estaciones que coincidan');
  });

  it('shows the error notice when the API fails', async () => {
    const { fixture, el } = setup(() => throwError(() => new Error('boom')));
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')).not.toBeNull();
  });
});
