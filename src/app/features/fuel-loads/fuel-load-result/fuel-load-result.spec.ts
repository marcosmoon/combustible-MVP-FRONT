import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { TestBed } from '@angular/core/testing';
import { FuelLoad } from '../fuel-load.model';
import { FuelLoadResult } from './fuel-load-result';

registerLocaleData(localeEsMx);

const load: FuelLoad = {
  id: 'l1',
  cardNumber: 'T-123',
  driverId: 'd1',
  driverName: 'Ana Pérez',
  vehicleId: 'v1',
  vehiclePlate: 'ABC-123',
  fuelStationId: 's1',
  fuelStationName: 'ESTACION UNO',
  loadDate: '2026-12-09',
  amount: 500,
  pricePerLiter: 25,
  liters: 1234.5,
};

describe('FuelLoadResult', () => {
  function setup(overrides: Partial<FuelLoad> = {}) {
    const fixture = TestBed.createComponent(FuelLoadResult);
    fixture.componentRef.setInput('load', { ...load, ...overrides });
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('shows the captured values', () => {
    const { el } = setup();

    expect(el.textContent).toContain('Carga guardada');
    expect(el.textContent).toContain('ESTACION UNO');
    expect(el.textContent).toContain('T-123');
    expect(el.textContent).toContain('Ana Pérez');
    expect(el.textContent).toContain('ABC-123');
    expect(el.textContent).toContain('09/12/2026');
    expect(el.textContent).toContain('$500.00');
    expect(el.textContent).toContain('$25.000');
    expect(el.textContent).toContain('1,234.50');
  });

  it('marks the missing driver and vehicle', () => {
    const { el } = setup({ driverId: null, driverName: null, vehicleId: null, vehiclePlate: null });

    expect(el.textContent).toContain('Sin conductor');
    expect(el.textContent).toContain('Sin vehículo');
  });

  it('emits again when asking for another load', () => {
    const { fixture, el } = setup();
    let emitted = false;
    fixture.componentInstance.again.subscribe(() => (emitted = true));

    el.querySelector<HTMLButtonElement>('button')?.click();

    expect(emitted).toBe(true);
  });
});
