import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { StationsService } from '../../stations/stations.service';
import { StatesService } from '../../states/states.service';
import { Paged, ReferencePrice, ReferencePriceQuery } from '../reference-price.model';
import { ReferencePricesService } from '../reference-prices.service';
import { ReferencePriceList } from './reference-price-list';

registerLocaleData(localeEsMx);

const reference: ReferencePrice = {
  id: 'r1',
  stateId: 'st1',
  stateName: 'Querétaro',
  fuelTypeId: 'f1',
  fuelTypeName: 'Magna',
  cutoffDate: '2026-12-07',
  price: 23.025,
  origin: 'CneCalculated',
  stationCount: 2,
};

describe('ReferencePriceList', () => {
  async function setup(
    listImpl?: (query: ReferencePriceQuery) => Observable<Paged<ReferencePrice>>,
  ) {
    const list = vi.fn(
      listImpl ?? (() => of({ items: [reference], page: 1, pageSize: 20, total: 1 })),
    );
    TestBed.configureTestingModule({
      imports: [ReferencePriceList],
      providers: [
        { provide: ReferencePricesService, useValue: { list } },
        {
          provide: StatesService,
          useValue: { list: () => of([{ id: 'st1', cveEnt: '22', name: 'Querétaro' }]) },
        },
        {
          provide: StationsService,
          useValue: { fuelTypes: () => of([{ id: 'f1', name: 'Magna' }]) },
        },
      ],
    });
    const fixture = TestBed.createComponent(ReferencePriceList);
    await fixture.whenStable();
    return { element: fixture.nativeElement as HTMLElement, fixture, list };
  }

  it('shows zone, fuel, date, origin and station count without edit actions', async () => {
    const { element } = await setup();

    const row = element.querySelector('tbody tr');
    expect(row?.textContent).toContain('Querétaro');
    expect(row?.textContent).toContain('Magna');
    expect(row?.textContent).toContain('07/12/2026');
    expect(row?.textContent).toContain('CNE calculado');
    expect(row?.textContent).toContain('2');
    const cells = row?.querySelectorAll('td');
    expect(cells?.[cells.length - 1].textContent?.trim()).toBe('2');
    expect(element.querySelector('tbody button')).toBeNull();
  });

  it('reloads the list with the chosen zone and fuel', async () => {
    const { element, fixture, list } = await setup();
    const [stateSelect, fuelSelect] = element.querySelectorAll<HTMLSelectElement>('select');

    stateSelect.value = 'st1';
    stateSelect.dispatchEvent(new Event('change'));
    fuelSelect.value = 'f1';
    fuelSelect.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(list).toHaveBeenLastCalledWith({
      stateId: 'st1',
      fuelTypeId: 'f1',
      page: 1,
      pageSize: 20,
    });
  });

  it('shows the error notice when the API fails', async () => {
    const { element } = await setup(() => throwError(() => new Error('boom')));

    expect(element.querySelector('app-api-error-notice')).not.toBeNull();
  });
});
