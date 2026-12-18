import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { DriversService } from '../../drivers/drivers.service';
import { RoutesService } from '../../routes/routes.service';
import { VehiclesService } from '../../vehicles/vehicles.service';
import { Trip } from '../trip.model';
import { TripsService } from '../trips.service';
import { TripList } from './trip-list';

const TRIP: Trip = {
  id: 't1',
  date: '2026-12-21',
  driverId: 'd1',
  driverName: 'Ana',
  vehicleId: 'v1',
  vehiclePlate: 'AAA-111',
  routeId: 'r1',
  routeName: 'Puebla',
  plannedKm: 410,
  odometerStart: 1000,
  odometerEnd: 1460,
  realKm: 460,
  deviationPercent: 12.2,
  explanation: null,
  status: 'NeedsExplanation',
};

describe('TripList', () => {
  function setup() {
    const trips = {
      list: vi.fn(() => of({ items: [TRIP], page: 1, pageSize: 20, total: 1 })),
      create: vi.fn(() => of(TRIP)),
      update: vi.fn(() => of(TRIP)),
      setOdometer: vi.fn(() => of(TRIP)),
    };
    const empty = () => of({ items: [], page: 1, pageSize: 100, total: 0 });
    TestBed.configureTestingModule({
      imports: [TripList],
      providers: [
        { provide: TripsService, useValue: trips },
        { provide: DriversService, useValue: { list: () => of([]) } },
        { provide: VehiclesService, useValue: { list: empty } },
        { provide: RoutesService, useValue: { list: empty } },
      ],
    });
    const fixture = TestBed.createComponent(TripList);
    return { fixture, el: fixture.nativeElement as HTMLElement, trips };
  }

  function button(el: HTMLElement, label: string): HTMLButtonElement {
    return [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === label)!;
  }

  async function explain(fixture: { whenStable(): Promise<void> }, el: HTMLElement) {
    await fixture.whenStable();
    button(el, 'Odómetro').click();
    await fixture.whenStable();
    const text = el.querySelector('#odo-explanation') as HTMLTextAreaElement;
    text.value = 'Desvío por obra';
    text.dispatchEvent(new Event('input'));
    button(el, 'Guardar odómetro')
      .closest('form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  it('shows planned against real km and saves the explanation', async () => {
    const { fixture, el, trips } = setup();
    await explain(fixture, el);

    expect(el.textContent).toContain('Falta explicación');
    expect(trips.setOdometer).toHaveBeenCalledWith('t1', {
      odometerStart: 1000,
      odometerEnd: 1460,
      explanation: 'Desvío por obra',
    });
    expect(el.querySelector('app-odometer-form')).toBeNull();
  });

  it('keeps the form open with the API error', async () => {
    const { fixture, el, trips } = setup();
    trips.setOdometer.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { errors: { odometerEnd: ['Regreso menor que la salida.'] } },
          }),
      ),
    );
    await explain(fixture, el);

    expect(el.textContent).toContain('Regreso menor que la salida.');
    expect(el.querySelector('app-odometer-form')).not.toBeNull();
  });
});
