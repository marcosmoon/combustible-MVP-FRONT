import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { CatalogItem } from '../../conuee-catalog.model';
import { ConueeCatalogService } from '../../conuee-catalog.service';
import { FuelType, VehicleModel } from '../vehicle-model.model';
import { VehicleModelsService } from '../vehicle-models.service';
import { VehicleModelForm } from './vehicle-model-form';

const MAGNA: FuelType = { id: 'f-magna', name: 'Magna', cneCode: '1' };
const PREMIUM: FuelType = { id: 'f-premium', name: 'Premium', cneCode: '2' };
const DIESEL: FuelType = { id: 'f-diesel', name: 'Diésel', cneCode: '3' };

function catalogItem(overrides: Partial<CatalogItem> = {}): CatalogItem {
  return {
    id: 'c1',
    brand: 'NISSAN',
    model: 'VERSA',
    year: 2026,
    fuelTypeText: 'Gasolina',
    combinedKmPerLiter: 17.5,
    isApplicable: true,
    notApplicableReason: null,
    versionId: 'v1',
    versionFileName: 'f.csv',
    versionImportedAt: '2026-01-01T00:00:00',
    versionSourceUrl: 'upload',
    allowedFuelTypeIds: [MAGNA.id, PREMIUM.id],
    ...overrides,
  };
}

function savedModel(overrides: Partial<VehicleModel> = {}): VehicleModel {
  return {
    id: 'm1',
    brand: 'NISSAN',
    model: 'VERSA',
    year: 2026,
    fuelTypeId: MAGNA.id,
    fuelTypeName: 'Magna',
    combinedKmPerLiter: 17.5,
    tankLiters: 41,
    origin: 'Conuee',
    vehicleReferenceDataId: 'c1',
    allowedFuelTypeIds: [MAGNA.id, PREMIUM.id],
    conueeVersionFileName: 'f.csv',
    ...overrides,
  };
}

describe('VehicleModelForm', () => {
  afterEach(() => vi.restoreAllMocks());

  function setup(options: { id?: string; items?: CatalogItem[]; existing?: VehicleModel } = {}) {
    const service = {
      fuelTypes: vi.fn(() => of([MAGNA, PREMIUM, DIESEL])),
      get: vi.fn(() => of(options.existing ?? savedModel())),
      createFromConuee: vi.fn(() => of(savedModel())),
      createManual: vi.fn(() => of(savedModel({ origin: 'Manual' }))),
      update: vi.fn(() => of(savedModel())),
    };
    const catalog = {
      list: vi.fn(() =>
        of({ items: options.items ?? [catalogItem()], page: 1, pageSize: 10, total: 1 }),
      ),
    };
    TestBed.configureTestingModule({
      imports: [VehicleModelForm],
      providers: [
        provideRouter([]),
        { provide: VehicleModelsService, useValue: service },
        { provide: ConueeCatalogService, useValue: catalog },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap(options.id ? { id: options.id } : {}) },
          },
        },
      ],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(VehicleModelForm);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, service, navigate };
  }

  async function pick(fixture: { whenStable(): Promise<void> }, el: HTMLElement) {
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('app-conuee-catalog-picker tbody button')?.click();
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

  function choose(select: HTMLSelectElement, value: string): void {
    select.value = value;
    select.dispatchEvent(new Event('input'));
    select.dispatchEvent(new Event('change'));
  }

  function submitForm(el: HTMLElement): void {
    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  function fuelNames(el: HTMLElement): string[] {
    return Array.from(el.querySelectorAll('#vm-fuel option'))
      .map((option) => option.textContent?.trim() ?? '')
      .filter((text) => text !== 'Selecciona…');
  }

  it('preselects and disables the only allowed fuel, and sends null for it', async () => {
    const { fixture, el, service, navigate } = setup({
      items: [catalogItem({ fuelTypeText: 'Diésel', allowedFuelTypeIds: [DIESEL.id] })],
    });
    await pick(fixture, el);

    const fuel = el.querySelector('#vm-fuel') as HTMLSelectElement;
    expect(fuel.disabled).toBe(true);
    expect(fuel.value).toBe(DIESEL.id);
    expect(el.textContent).toContain('Asignado por CONUEE');

    await fill(fixture, el.querySelector('#vm-tank') as HTMLInputElement, '80');
    submitForm(el);
    await fixture.whenStable();

    expect(service.createFromConuee).toHaveBeenCalledWith({
      vehicleReferenceDataId: 'c1',
      fuelTypeId: null,
      tankLiters: 80,
    });
    expect(navigate).toHaveBeenCalledWith('/vehicle-reference/vehicle-models');
  });

  it('offers only the allowed gasoline types for a CONUEE vehicle', async () => {
    const { fixture, el, service } = setup();
    await pick(fixture, el);

    expect(fuelNames(el)).toEqual(['Magna', 'Premium']);
    expect((el.querySelector('#vm-fuel') as HTMLSelectElement).disabled).toBe(false);
    expect(el.textContent).toContain('NISSAN');

    choose(el.querySelector('#vm-fuel') as HTMLSelectElement, PREMIUM.id);
    await fill(fixture, el.querySelector('#vm-tank') as HTMLInputElement, '41');
    submitForm(el);
    await fixture.whenStable();

    expect(service.createFromConuee).toHaveBeenCalledWith({
      vehicleReferenceDataId: 'c1',
      fuelTypeId: PREMIUM.id,
      tankLiters: 41,
    });
  });

  it('requires every manual field before sending', async () => {
    const { fixture, el, service } = setup();
    await fixture.whenStable();
    el.querySelector<HTMLInputElement>('input[value=Manual]')?.click();
    await fixture.whenStable();
    expect(fuelNames(el)).toEqual(['Magna', 'Premium', 'Diésel']);

    submitForm(el);
    await fixture.whenStable();

    expect(service.createManual).not.toHaveBeenCalled();
    expect(el.querySelectorAll('.form-field__errors').length).toBe(6);
    expect(el.querySelector('#vm-brand')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('rejects a non-positive tank', async () => {
    const { fixture, el, service } = setup();
    await pick(fixture, el);
    await fill(fixture, el.querySelector('#vm-tank') as HTMLInputElement, '0');
    submitForm(el);
    await fixture.whenStable();

    expect(service.createFromConuee).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Debe ser mayor a 0.');
  });

  it('shows 400 field errors on their fields', async () => {
    const { fixture, el, service } = setup();
    service.createFromConuee.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { errors: { tankLiters: ['Tanque fuera de rango.'] } },
          }),
      ),
    );
    await pick(fixture, el);
    choose(el.querySelector('#vm-fuel') as HTMLSelectElement, MAGNA.id);
    await fill(fixture, el.querySelector('#vm-tank') as HTMLInputElement, '9999');
    submitForm(el);
    await fixture.whenStable();

    expect(el.querySelector('#vm-tank-error')?.textContent).toContain('Tanque fuera de rango.');
    expect(el.querySelector('#vm-tank')?.getAttribute('aria-describedby')).toContain(
      'vm-tank-error',
    );
    expect(el.querySelector('app-api-error-notice')).toBeNull();
  });

  it('shows the API detail in the notice on 409', async () => {
    const { fixture, el, service } = setup();
    service.createFromConuee.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 409, error: { detail: 'Ya existe ese modelo.' } }),
      ),
    );
    await pick(fixture, el);
    choose(el.querySelector('#vm-fuel') as HTMLSelectElement, MAGNA.id);
    await fill(fixture, el.querySelector('#vm-tank') as HTMLInputElement, '41');
    submitForm(el);
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'Ya existe ese modelo.',
    );
  });

  it('disables Guardar while the request is in flight', async () => {
    const { fixture, el, service } = setup();
    const pending = new Subject<VehicleModel>();
    service.createFromConuee.mockReturnValue(pending);
    await pick(fixture, el);
    choose(el.querySelector('#vm-fuel') as HTMLSelectElement, MAGNA.id);
    await fill(fixture, el.querySelector('#vm-tank') as HTMLInputElement, '41');

    submitForm(el);
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();

    expect(el.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled).toBe(true);
    submitForm(el);
    expect(service.createFromConuee).toHaveBeenCalledTimes(1);
  });

  it('edits a CONUEE model with read-only official data and updates it', async () => {
    const { fixture, el, service } = setup({ id: 'm1' });
    await fixture.whenStable();

    expect(el.textContent).toContain('Dato oficial de CONUEE');
    expect(el.querySelector('#vm-brand')).toBeNull();
    expect(fuelNames(el)).toEqual(['Magna', 'Premium']);
    expect((el.querySelector('#vm-tank') as HTMLInputElement).value).toBe('41');

    await fill(fixture, el.querySelector('#vm-tank') as HTMLInputElement, '45');
    submitForm(el);
    await fixture.whenStable();

    expect(service.update).toHaveBeenCalledWith('m1', {
      brand: 'NISSAN',
      model: 'VERSA',
      year: 2026,
      fuelTypeId: MAGNA.id,
      combinedKmPerLiter: 17.5,
      tankLiters: 45,
    });
  });

  it('edits every field of a manual model', async () => {
    const { fixture, el } = setup({ id: 'm1', existing: savedModel({ origin: 'Manual' }) });
    await fixture.whenStable();

    expect((el.querySelector('#vm-brand') as HTMLInputElement).value).toBe('NISSAN');
    expect(fuelNames(el)).toEqual(['Magna', 'Premium', 'Diésel']);
  });
});
