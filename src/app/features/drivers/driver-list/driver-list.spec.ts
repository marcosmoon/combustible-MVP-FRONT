import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { Driver } from '../driver.model';
import { DriversService } from '../drivers.service';
import { DriverList } from './driver-list';

function driver(overrides: Partial<Driver> = {}): Driver {
  return {
    id: 'd1',
    corporateUserId: 'u1',
    name: 'Ana Pérez',
    email: 'ana@a.mx',
    cardNumbers: ['QR0001'],
    cardNumber: 'QR0001',
    vehicleId: 'v1',
    vehiclePlate: 'ABC-123',
    missingCard: false,
    missingVehicle: false,
    inactiveInCorporate: false,
    ...overrides,
  };
}

describe('DriverList', () => {
  function setup(list: () => Observable<Driver[]>) {
    TestBed.configureTestingModule({
      imports: [DriverList],
      providers: [provideRouter([]), { provide: DriversService, useValue: { list: vi.fn(list) } }],
    });
    const fixture = TestBed.createComponent(DriverList);
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('renders the driver with the card from the corporate and the usual vehicle', async () => {
    const { fixture, el } = setup(() => of([driver()]));
    await fixture.whenStable();

    const row = el.querySelector('tbody tr');
    expect(row?.textContent).toContain('Ana Pérez');
    expect(row?.textContent).toContain('QR0001');
    expect(row?.textContent).toContain('ABC-123');
    expect(el.querySelector('a[href="/drivers/new"]')?.textContent).toContain('Agregar conductor');
  });

  it('shows the warnings the API flags', async () => {
    const { fixture, el } = setup(() =>
      of([
        driver({
          cardNumbers: [],
          cardNumber: null,
          vehicleId: null,
          vehiclePlate: null,
          missingCard: true,
          missingVehicle: true,
          inactiveInCorporate: true,
        }),
      ]),
    );
    await fixture.whenStable();

    const text = el.querySelector('tbody tr')?.textContent ?? '';
    expect(text).toContain('Sin tarjeta');
    expect(text).toContain('Sin vehículo');
    expect(text).toContain('Inactivo en el sistema corporativo');
  });

  it('navigates to the vehicle assignment', async () => {
    const { fixture, el } = setup(() => of([driver()]));
    await fixture.whenStable();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    el.querySelector<HTMLButtonElement>('tbody button')?.click();

    expect(navigate).toHaveBeenCalledWith(['/drivers', 'd1']);
  });

  it('shows the error notice when the request fails', async () => {
    const { fixture, el } = setup(() => throwError(() => new Error('boom')));
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')).not.toBeNull();
  });
});
