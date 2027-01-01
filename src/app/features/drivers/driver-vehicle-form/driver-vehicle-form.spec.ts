import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Vehicle } from '../../vehicles/vehicle.model';
import { VehiclesService } from '../../vehicles/vehicles.service';
import { Driver } from '../driver.model';
import { DriversService } from '../drivers.service';
import { DriverVehicleForm } from './driver-vehicle-form';

function vehicle(id: string, plate: string, active = true): Vehicle {
  return {
    id,
    plate,
    vehicleModelId: 'm1',
    brand: 'NISSAN',
    model: 'VERSA',
    year: 2026,
    fuelTypeId: 'f1',
    fuelTypeName: 'Magna',
    tankLiters: 41,
    tankSource: 'Catalog',
    combinedKmPerLiter: 17.5,
    performanceSource: 'Catalog',
    kmPerDay: null,
    effectiveKmPerDay: 120,
    kmPerDaySource: 'CompanyDefault',
    active,
  };
}

const DRIVER: Driver = {
  id: 'd1',
  corporateUserId: 'u1',
  name: 'Ana Pérez',
  email: null,
  cardNumbers: ['PAY0001', 'QR0001'],
  cardNumber: 'QR0001',
  vehicleId: 'v1',
  vehiclePlate: 'AAA-111',
  missingCard: false,
  missingVehicle: false,
  inactiveInCorporate: false,
  hasAppAccess: false,
};

describe('DriverVehicleForm', () => {
  function setup(current: Driver = DRIVER) {
    const drivers = { get: vi.fn(() => of(current)), setAssignment: vi.fn(() => of(DRIVER)) };
    const vehicles = {
      list: vi.fn(() =>
        of({
          items: [
            vehicle('v1', 'AAA-111'),
            vehicle('v2', 'BBB-222'),
            vehicle('v3', 'OFF-000', false),
          ],
          page: 1,
          pageSize: 100,
          total: 3,
        }),
      ),
    };
    TestBed.configureTestingModule({
      imports: [DriverVehicleForm],
      providers: [
        provideRouter([]),
        { provide: DriversService, useValue: drivers },
        { provide: VehiclesService, useValue: vehicles },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['id', 'd1']]) } } },
      ],
    });
    const fixture = TestBed.createComponent(DriverVehicleForm);
    return { fixture, el: fixture.nativeElement as HTMLElement, drivers };
  }

  it('shows only active vehicles, with the current one selected', async () => {
    const { fixture, el } = setup();
    await fixture.whenStable();

    const select = el.querySelector<HTMLSelectElement>('#driver-vehicle')!;
    expect([...select.options].map((o) => o.value)).toEqual(['', 'v1', 'v2']);
    expect(select.value).toBe('v1');
  });

  it('keeps the current vehicle selectable even when it is not in the active list', async () => {
    const { fixture, el } = setup({ ...DRIVER, vehicleId: 'gone', vehiclePlate: 'OLD-999' });
    await fixture.whenStable();

    const select = el.querySelector<HTMLSelectElement>('#driver-vehicle')!;
    expect(select.value).toBe('gone');
    expect(select.selectedOptions[0].textContent).toContain('OLD-999');
  });

  it('flags a deactivated current vehicle and blocks saving it unchanged', async () => {
    const { fixture, el } = setup({ ...DRIVER, vehicleId: 'v3', vehiclePlate: 'OFF-000' });
    await fixture.whenStable();

    const select = el.querySelector<HTMLSelectElement>('#driver-vehicle')!;
    expect(select.value).toBe('v3');
    expect(select.selectedOptions[0].textContent).toContain('OFF-000 (actual, de baja)');
    expect(el.querySelector('.hint')?.textContent).toContain('está dado de baja');

    const save = el.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(save.disabled).toBe(true);

    select.value = 'v2';
    select.dispatchEvent(new Event('input'));
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(save.disabled).toBe(false);
  });

  it('saves the chosen vehicle and goes back to the list', async () => {
    const { fixture, el, drivers } = setup();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    await fixture.whenStable();
    const select = el.querySelector<HTMLSelectElement>('#driver-vehicle')!;
    select.value = 'v2';
    select.dispatchEvent(new Event('input'));
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(drivers.setAssignment).toHaveBeenCalledWith('d1', {
      vehicleId: 'v2',
      cardNumber: 'QR0001',
    });
    expect(navigate).toHaveBeenCalledWith(['/drivers']);
  });

  it('clears the usual vehicle when no vehicle is chosen', async () => {
    const { fixture, el, drivers } = setup();
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    await fixture.whenStable();
    const select = el.querySelector<HTMLSelectElement>('#driver-vehicle')!;
    select.value = '';
    select.dispatchEvent(new Event('input'));
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(drivers.setAssignment).toHaveBeenCalledWith('d1', {
      vehicleId: null,
      cardNumber: 'QR0001',
    });
  });

  it('offers the user cards with the assigned one selected', async () => {
    const { fixture, el } = setup();
    await fixture.whenStable();

    const select = el.querySelector<HTMLSelectElement>('#driver-card')!;
    expect([...select.options].map((o) => o.value)).toEqual(['', 'PAY0001', 'QR0001']);
    expect(select.value).toBe('QR0001');
  });

  it('flags an assigned card that is no longer active and blocks saving it unchanged', async () => {
    const { fixture, el } = setup({
      ...DRIVER,
      cardNumbers: ['PAY0001'],
      cardNumber: 'QR0001',
      missingCard: true,
    });
    await fixture.whenStable();

    const select = el.querySelector<HTMLSelectElement>('#driver-card')!;
    expect(select.value).toBe('QR0001');
    expect(select.selectedOptions[0].textContent).toContain('QR0001 (actual, inactiva)');
    expect(el.textContent).toContain('ya no está activa en el sistema corporativo');

    const save = el.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(save.disabled).toBe(true);

    select.value = 'PAY0001';
    select.dispatchEvent(new Event('input'));
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(save.disabled).toBe(false);
  });

  it('saves the chosen card, or none to clear it', async () => {
    const { fixture, el, drivers } = setup();
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    await fixture.whenStable();
    const select = el.querySelector<HTMLSelectElement>('#driver-card')!;
    select.value = 'PAY0001';
    select.dispatchEvent(new Event('input'));
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();

    expect(drivers.setAssignment).toHaveBeenCalledWith('d1', {
      vehicleId: 'v1',
      cardNumber: 'PAY0001',
    });
  });

  it('shows the API error on the card field', async () => {
    const { fixture, el, drivers } = setup();
    drivers.setAssignment.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: {
              errors: { cardNumber: ['La tarjeta no pertenece al conductor o no está activa.'] },
            },
          }),
      ),
    );
    await fixture.whenStable();

    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(el.textContent).toContain('La tarjeta no pertenece al conductor o no está activa.');
  });
});
