import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { PagedResponse } from '../../../shared/models/paged-response';
import { Vehicle, VehicleQuery } from '../vehicle.model';
import { VehiclesService } from '../vehicles.service';
import { VehicleList } from './vehicle-list';

function vehicle(overrides: Partial<Vehicle> = {}): Vehicle {
  return {
    id: 'v1',
    plate: 'ABC-123',
    vehicleModelId: 'm1',
    brand: 'NISSAN',
    model: 'VERSA',
    year: 2026,
    fuelTypeId: 'f1',
    fuelTypeName: 'Magna',
    tankLiters: 41,
    tankSource: 'Catalog',
    combinedKmPerLiter: 17.5,
    performanceSource: 'Adjusted',
    active: true,
    ...overrides,
  };
}

function page(items: Vehicle[]): PagedResponse<Vehicle> {
  return { items, page: 1, pageSize: 20, total: items.length };
}

describe('VehicleList', () => {
  function setup(list: (q: VehicleQuery) => Observable<PagedResponse<Vehicle>>) {
    const service = { list: vi.fn(list) };
    TestBed.configureTestingModule({
      imports: [VehicleList],
      providers: [provideRouter([]), { provide: VehiclesService, useValue: service }],
    });
    const fixture = TestBed.createComponent(VehicleList);
    return { fixture, el: fixture.nativeElement as HTMLElement, service };
  }

  it('renders the vehicles with the source of each adjusted value', async () => {
    const { fixture, el } = setup(() => of(page([vehicle()])));
    await fixture.whenStable();

    const row = el.querySelector('tbody tr');
    expect(row?.textContent).toContain('ABC-123');
    expect(row?.textContent).toContain('NISSAN VERSA');
    expect(row?.textContent).toContain('17.50');
    expect(row?.textContent).toContain('41.00 L');
    expect(row?.textContent).toContain('Catálogo');
    expect(row?.textContent).toContain('Ajustado');
    expect(el.querySelector('a[href="/vehicles/new"]')?.textContent).toContain('Nuevo vehículo');
  });

  it('navigates to the edit page', async () => {
    const { fixture, el } = setup(() => of(page([vehicle()])));
    await fixture.whenStable();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    el.querySelector<HTMLButtonElement>('tbody button')?.click();

    expect(navigate).toHaveBeenCalledWith(['/vehicles', 'v1']);
  });

  it('shows the error notice when the request fails', async () => {
    const { fixture, el } = setup(() => throwError(() => new Error('boom')));
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')).not.toBeNull();
  });
});
