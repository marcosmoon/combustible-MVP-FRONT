import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { DriversService } from '../../drivers/drivers.service';
import { RoutesService } from '../../routes/routes.service';
import { VehiclesService } from '../../vehicles/vehicles.service';
import { ImportTripsResult, Trip } from '../trip.model';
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
      import: vi.fn(() =>
        of<ImportTripsResult>({ imported: 1, created: 1, updated: 0, errors: [] }),
      ),
    };
    const empty = () => of({ items: [], page: 1, pageSize: 100, total: 0 });
    const companyId = signal<string | null>('c1');
    const drivers = { list: vi.fn(() => of([])) };
    TestBed.configureTestingModule({
      imports: [TripList],
      providers: [
        { provide: TripsService, useValue: trips },
        { provide: DriversService, useValue: drivers },
        { provide: SelectedCompanyService, useValue: { companyId } },
        { provide: VehiclesService, useValue: { list: empty } },
        { provide: RoutesService, useValue: { list: empty } },
      ],
    });
    const fixture = TestBed.createComponent(TripList);
    return { fixture, el: fixture.nativeElement as HTMLElement, trips, drivers, companyId };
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

  it('does not offer to edit a closed trip', async () => {
    const { fixture, el } = setup();
    await fixture.whenStable();

    expect(button(el, 'Odómetro')).toBeDefined();
    expect(button(el, 'Editar')).toBeUndefined();
  });

  it('closes the form and reloads the options when the company changes', async () => {
    const { fixture, el, drivers, companyId } = setup();
    await fixture.whenStable();
    button(el, 'Odómetro').click();
    await fixture.whenStable();

    companyId.set('c2');
    await fixture.whenStable();

    expect(el.querySelector('app-odometer-form')).toBeNull();
    expect(drivers.list).toHaveBeenCalledTimes(2);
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

  it('imports a CSV, shows the result and refreshes the list', async () => {
    const { fixture, el, trips } = setup();
    await fixture.whenStable();
    button(el, 'Importar CSV').click();
    await fixture.whenStable();

    const input = el.querySelector('#trip-import-file') as HTMLInputElement;
    const file = new File(['fecha,conductor,placa,ruta\n2026-12-21,Ana,AAA-111,Puebla'], 'a.csv');
    Object.defineProperty(input, 'files', { value: { item: () => file } });
    input.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(trips.import).toHaveBeenCalled());
    await fixture.whenStable();

    expect(trips.import).toHaveBeenCalledWith([
      { date: '2026-12-21', driver: 'Ana', plate: 'AAA-111', route: 'Puebla' },
    ]);
    expect(el.querySelector('.trip-import__result')?.textContent).toContain(
      '1 asignación importada',
    );
    expect(trips.list).toHaveBeenCalledTimes(2);
  });

  it('points at the line of the file that the API rejected', async () => {
    const { fixture, el, trips } = setup();
    trips.import.mockReturnValue(
      of({
        imported: 1,
        created: 1,
        updated: 0,
        errors: [{ row: 2, message: 'No existe el conductor «Nadie».' }],
      }),
    );
    await fixture.whenStable();
    button(el, 'Importar CSV').click();
    await fixture.whenStable();

    const input = el.querySelector('#trip-import-file') as HTMLInputElement;
    const file = new File(
      [
        'fecha,conductor,placa,ruta\n2026-12-21,Ana,AAA-111,Puebla\n\n2026-12-21,Nadie,AAA-111,Puebla',
      ],
      'a.csv',
    );
    Object.defineProperty(input, 'files', { value: { item: () => file } });
    input.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(trips.import).toHaveBeenCalled());
    await fixture.whenStable();

    expect(el.querySelector('.trip-import__result li')?.textContent).toContain(
      'Línea 4: No existe el conductor «Nadie».',
    );
  });

  it('does not call the API with a file that has the wrong header', async () => {
    const { fixture, el, trips } = setup();
    await fixture.whenStable();
    button(el, 'Importar CSV').click();
    await fixture.whenStable();

    const input = el.querySelector('#trip-import-file') as HTMLInputElement;
    const file = new File(['a,b\n1,2'], 'a.csv');
    Object.defineProperty(input, 'files', { value: { item: () => file } });
    input.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(el.querySelector('[role="alert"]')).not.toBeNull());

    expect(trips.import).not.toHaveBeenCalled();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('encabezado');
  });
});
