import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { PagedResponse } from '../../../shared/models/paged-response';
import { SetVehicleStatusRequest, Vehicle, VehicleQuery } from '../vehicle.model';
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
    kmPerDay: null,
    effectiveKmPerDay: 120,
    kmPerDaySource: 'CompanyDefault',
    active: true,
    ...overrides,
  };
}

function page(items: Vehicle[]): PagedResponse<Vehicle> {
  return { items, page: 1, pageSize: 20, total: items.length };
}

describe('VehicleList', () => {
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
    list: (q: VehicleQuery) => Observable<PagedResponse<Vehicle>>,
    setStatus: (id: string, request: SetVehicleStatusRequest) => Observable<Vehicle> = () =>
      of(vehicle()),
  ) {
    const service = { list: vi.fn(list), setStatus: vi.fn(setStatus) };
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
    expect(row?.textContent).toContain('120.00');
    expect(row?.textContent).toContain('41.00 L');
    expect(row?.textContent).toContain('Empresa');
    expect(row?.textContent).toContain('Catálogo');
    expect(row?.textContent).toContain('Ajustado');
    expect(row?.textContent).toContain('Activo');
    expect(el.querySelector('a[href="/vehicles/new"]')?.textContent).toContain('Nuevo vehículo');
    expect(el.querySelector('thead')?.textContent).toContain('Origen km/día');
  });

  it('navigates to the edit page', async () => {
    const { fixture, el } = setup(() => of(page([vehicle()])));
    await fixture.whenStable();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    el.querySelector<HTMLButtonElement>('tbody button')?.click();

    expect(navigate).toHaveBeenCalledWith(['/vehicles', 'v1']);
  });

  it('deactivates a vehicle after the confirmation', async () => {
    const { fixture, el, service } = setup(() => of(page([vehicle()])));
    await fixture.whenStable();

    const deactivate = [...el.querySelectorAll<HTMLButtonElement>('tbody button')].find(
      (button) => button.textContent?.trim() === 'Dar de baja',
    )!;
    deactivate.click();
    await fixture.whenStable();
    expect(el.querySelector('dialog')?.open).toBe(true);

    const confirm = [...el.querySelectorAll<HTMLButtonElement>('dialog button')].find(
      (button) => button.textContent?.trim() === 'Dar de baja',
    )!;
    confirm.click();
    await fixture.whenStable();

    expect(service.setStatus).toHaveBeenCalledWith('v1', { active: false });
  });

  it('offers to reactivate a deactivated vehicle', async () => {
    const { fixture, el, service } = setup(() => of(page([vehicle({ active: false })])));
    await fixture.whenStable();

    const row = el.querySelector('tbody tr');
    expect(row?.textContent).toContain('Baja');
    const labels = [...el.querySelectorAll<HTMLButtonElement>('tbody button')].map((button) =>
      button.textContent?.trim(),
    );
    expect(labels).toEqual(['Editar', 'Reactivar']);

    el.querySelectorAll<HTMLButtonElement>('tbody button')[1].click();
    await fixture.whenStable();

    expect(service.setStatus).toHaveBeenCalledWith('v1', { active: true });
  });

  it('shows the API detail when the status change fails', async () => {
    const detail = 'No se puede dar de baja un vehículo con cargas pendientes.';
    const { fixture, el } = setup(
      () => of(page([vehicle()])),
      () => throwError(() => new HttpErrorResponse({ status: 400, error: { detail } })),
    );
    await fixture.whenStable();

    const deactivate = [...el.querySelectorAll<HTMLButtonElement>('tbody button')].find(
      (button) => button.textContent?.trim() === 'Dar de baja',
    )!;
    deactivate.click();
    await fixture.whenStable();
    const confirm = [...el.querySelectorAll<HTMLButtonElement>('dialog button')].find(
      (button) => button.textContent?.trim() === 'Dar de baja',
    )!;
    confirm.click();
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(detail);
  });

  it('shows the error notice when the request fails', async () => {
    const { fixture, el } = setup(() => throwError(() => new Error('boom')));
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')).not.toBeNull();
  });
});
