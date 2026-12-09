import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { PagedResponse } from '../../../../shared/models/paged-response';
import { VehicleModel, VehicleModelQuery } from '../vehicle-model.model';
import { VehicleModelsService } from '../vehicle-models.service';
import { VehicleModelList } from './vehicle-model-list';

function model(overrides: Partial<VehicleModel> = {}): VehicleModel {
  return {
    id: 'm1',
    brand: 'NISSAN',
    model: 'VERSA',
    year: 2026,
    fuelTypeId: 'f1',
    fuelTypeName: 'Magna',
    combinedKmPerLiter: 17.5,
    tankLiters: 41,
    origin: 'Conuee',
    vehicleReferenceDataId: 'r1',
    allowedFuelTypeIds: ['f1'],
    conueeVersionFileName: 'catalogo_rendimientos_2026.csv',
    ...overrides,
  };
}

function page(items: VehicleModel[]): PagedResponse<VehicleModel> {
  return { items, page: 1, pageSize: 20, total: items.length };
}

describe('VehicleModelList', () => {
  function setup(list: (q: VehicleModelQuery) => Observable<PagedResponse<VehicleModel>>) {
    const service = { list: vi.fn(list) };
    TestBed.configureTestingModule({
      imports: [VehicleModelList],
      providers: [provideRouter([]), { provide: VehicleModelsService, useValue: service }],
    });
    const fixture = TestBed.createComponent(VehicleModelList);
    return { fixture, el: fixture.nativeElement as HTMLElement, service };
  }

  it('renders the models with their origin and a create link', async () => {
    const { fixture, el } = setup(() =>
      of(page([model(), model({ id: 'm2', origin: 'Manual', brand: 'KIA' })])),
    );
    await fixture.whenStable();

    const rows = el.querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('17.50');
    expect(rows[0].textContent).toContain('41.00 L');
    expect(rows[0].textContent).toContain('CONUEE');
    expect(rows[1].textContent).toContain('Manual');
    expect(
      el.querySelector('a[href="/vehicle-reference/vehicle-models/new"]')?.textContent,
    ).toContain('Nuevo modelo');
  });

  it('navigates to the edit page', async () => {
    const { fixture, el } = setup(() => of(page([model()])));
    await fixture.whenStable();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    el.querySelector<HTMLButtonElement>('tbody button')?.click();

    expect(navigate).toHaveBeenCalledWith(['/vehicle-reference/vehicle-models', 'm1']);
  });

  it('filters by origin and resets the page', async () => {
    const { fixture, el, service } = setup(() => of(page([model()])));
    await fixture.whenStable();

    const select = el.querySelector('#filter-origin') as HTMLSelectElement;
    select.value = 'Manual';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(service.list.mock.calls.at(-1)?.[0]).toMatchObject({ origin: 'Manual', page: 1 });
  });

  it('shows the error notice when the request fails', async () => {
    const { fixture, el } = setup(() => throwError(() => new Error('boom')));
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')).not.toBeNull();
  });
});
