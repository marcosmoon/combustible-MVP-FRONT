import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { VehicleModel } from '../../vehicle-reference/vehicle-models/vehicle-model.model';
import { VehicleModelsService } from '../../vehicle-reference/vehicle-models/vehicle-models.service';
import { Vehicle } from '../vehicle.model';
import { VehiclesService } from '../vehicles.service';
import { VehicleForm } from './vehicle-form';

registerLocaleData(localeEsMx);

const model: VehicleModel = {
  id: 'm1',
  brand: 'NISSAN',
  model: 'VERSA',
  year: 2026,
  fuelTypeId: 'f1',
  fuelTypeName: 'Magna',
  combinedKmPerLiter: 17.5,
  tankLiters: 41,
  origin: 'Manual',
  vehicleReferenceDataId: null,
  allowedFuelTypeIds: ['f1'],
  conueeVersionFileName: null,
};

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

describe('VehicleForm', () => {
  afterEach(() => vi.restoreAllMocks());

  function setup(options: { id?: string; existing?: Vehicle } = {}) {
    const service = {
      get: vi.fn(() => of(options.existing ?? vehicle())),
      create: vi.fn(() => of(vehicle())),
      update: vi.fn(() => of(vehicle())),
    };
    const models = {
      list: vi.fn(() => of({ items: [model], page: 1, pageSize: 10, total: 1 })),
    };
    TestBed.configureTestingModule({
      imports: [VehicleForm],
      providers: [
        provideRouter([]),
        { provide: VehiclesService, useValue: service },
        { provide: VehicleModelsService, useValue: models },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap(options.id ? { id: options.id } : {}) },
          },
        },
      ],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(VehicleForm);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, service, navigate };
  }

  async function pick(fixture: { whenStable(): Promise<void> }, el: HTMLElement) {
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('app-vehicle-model-picker tbody button')?.click();
    await fixture.whenStable();
  }

  async function fill(
    fixture: { whenStable(): Promise<void> },
    input: HTMLInputElement,
    value: string,
  ) {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  function submitForm(el: HTMLElement): void {
    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  it('creates a vehicle with the picked model and the plate', async () => {
    const { fixture, el, service, navigate } = setup();
    await pick(fixture, el);

    expect(el.textContent).toContain('NISSAN');
    expect(el.textContent).toContain('41');
    await fill(fixture, el.querySelector('#vh-plate') as HTMLInputElement, 'ABC-123');
    submitForm(el);
    await fixture.whenStable();

    expect(service.create).toHaveBeenCalledWith({ plate: 'ABC-123', vehicleModelId: 'm1' });
    expect(navigate).toHaveBeenCalledWith('/vehicles');
  });

  it('requires the plate before sending', async () => {
    const { fixture, el, service } = setup();
    await pick(fixture, el);

    submitForm(el);
    await fixture.whenStable();

    expect(service.create).not.toHaveBeenCalled();
    expect(el.querySelector('#vh-plate')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('edits the tank and performance showing their current source', async () => {
    const { fixture, el, service, navigate } = setup({
      id: 'v1',
      existing: vehicle({ tankSource: 'Adjusted', performanceSource: 'Catalog' }),
    });
    await fixture.whenStable();

    expect((el.querySelector('#vh-tank') as HTMLInputElement).value).toBe('41');
    expect(el.textContent).toContain('Origen actual: Ajustado.');
    expect(el.textContent).toContain('Origen actual: Catálogo.');
    expect(el.textContent).toContain('Origen actual: Empresa (120 km/día).');
    expect(el.querySelector('#vh-plate')).toBeNull();

    await fill(fixture, el.querySelector('#vh-tank') as HTMLInputElement, '55');
    await fill(fixture, el.querySelector('#vh-km') as HTMLInputElement, '12.5');
    submitForm(el);
    await fixture.whenStable();

    expect(service.update).toHaveBeenCalledWith('v1', {
      tankLiters: 55,
      combinedKmPerLiter: 12.5,
      kmPerDay: null,
    });
    expect(navigate).toHaveBeenCalledWith('/vehicles');
  });

  it('edits the vehicle km per day showing its own value as source', async () => {
    const { fixture, el, service } = setup({
      id: 'v1',
      existing: vehicle({ kmPerDay: 42, effectiveKmPerDay: 42, kmPerDaySource: 'Vehicle' }),
    });
    await fixture.whenStable();

    expect((el.querySelector('#vh-km-day') as HTMLInputElement).value).toBe('42');
    expect(el.textContent).toContain(
      'Origen actual: Vehículo. Si lo dejas vacío, se usa el valor de la empresa.',
    );

    await fill(fixture, el.querySelector('#vh-km-day') as HTMLInputElement, '85.5');
    submitForm(el);
    await fixture.whenStable();

    expect(service.update).toHaveBeenCalledWith('v1', {
      tankLiters: 41,
      combinedKmPerLiter: 17.5,
      kmPerDay: 85.5,
    });
  });

  it('rejects a non-positive km per day', async () => {
    const { fixture, el, service } = setup({ id: 'v1' });
    await fixture.whenStable();

    await fill(fixture, el.querySelector('#vh-km-day') as HTMLInputElement, '0');
    submitForm(el);
    await fixture.whenStable();

    expect(service.update).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Debe ser mayor a 0.');
  });

  it('rejects a km per day above the maximum', async () => {
    const { fixture, el, service } = setup({ id: 'v1' });
    await fixture.whenStable();

    await fill(fixture, el.querySelector('#vh-km-day') as HTMLInputElement, '1000000');
    submitForm(el);
    await fixture.whenStable();

    expect(service.update).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Máximo 999,999.99 km/día.');
  });

  it('shows a server error about the km per day on the field', async () => {
    const { fixture, el, service } = setup({ id: 'v1' });
    service.update.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { errors: { kmPerDay: ['El km por día no es válido.'] } },
          }),
      ),
    );
    await fixture.whenStable();
    submitForm(el);
    await fixture.whenStable();

    expect(el.textContent).toContain('El km por día no es válido.');
    expect(el.querySelector('#vh-km-day')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('rejects a non-positive tank', async () => {
    const { fixture, el, service } = setup({ id: 'v1' });
    await fixture.whenStable();

    await fill(fixture, el.querySelector('#vh-tank') as HTMLInputElement, '0');
    submitForm(el);
    await fixture.whenStable();

    expect(service.update).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Debe ser mayor a 0.');
  });

  it('shows the API detail in the notice on 409', async () => {
    const { fixture, el, service } = setup();
    service.create.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { detail: 'Ya existe un vehículo con esa placa en la empresa.' },
          }),
      ),
    );
    await pick(fixture, el);
    await fill(fixture, el.querySelector('#vh-plate') as HTMLInputElement, 'ABC-123');
    submitForm(el);
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'Ya existe un vehículo con esa placa en la empresa.',
    );
  });

  it('shows a server error about the selected model in the notice', async () => {
    const { fixture, el, service } = setup();
    service.create.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { errors: { vehicleModelId: ['El modelo no existe.'] } },
          }),
      ),
    );
    await pick(fixture, el);
    await fill(fixture, el.querySelector('#vh-plate') as HTMLInputElement, 'ABC-123');
    submitForm(el);
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain('El modelo no existe.');
  });
});
