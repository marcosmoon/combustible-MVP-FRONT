import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { RoutesService } from '../../routes/routes.service';
import { Week } from '../../trips/trip.model';
import { TripsService } from '../../trips/trips.service';
import { VehiclesService } from '../../vehicles/vehicles.service';
import { AssignmentWeek } from './assignment-week';

function week(): Week {
  const days = (cells: Record<number, object>) =>
    Array.from({ length: 7 }, (_, i) => ({
      date: `2026-10-${26 + i}`.replace('-3', '-3').replace('2026-10-32', '2026-11-01'),
      assignmentId: null,
      vehicleId: null,
      vehiclePlate: null,
      routeId: null,
      routeName: null,
      closed: false,
      substitution: false,
      note: null,
      ...cells[i],
    }));
  return {
    from: '2026-10-26',
    to: '2026-11-01',
    drivers: [
      {
        driverId: 'd1',
        driverName: 'Marta Rivas',
        usualVehicleId: 'v1',
        usualPlate: 'UFR-482-A',
        days: days({ 5: { note: 'Libre, la cubre Sofía Cano' } }),
      },
      {
        driverId: 'd2',
        driverName: 'Sofía Cano',
        usualVehicleId: 'v2',
        usualPlate: 'UFR-517-B',
        days: days({
          5: {
            assignmentId: 'a1',
            vehicleId: 'v1',
            vehiclePlate: 'UFR-482-A',
            routeId: 'r1',
            routeName: 'Norte',
            substitution: true,
            note: 'Sustituye a Marta Rivas',
          },
        }),
      },
    ],
  };
}

describe('AssignmentWeek', () => {
  beforeEach(() => {
    // jsdom has no dialog methods.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.open = false;
    };
  });

  function setup() {
    const trips = {
      week: vi.fn(() => of(week())),
      create: vi.fn(() => of({})),
      update: vi.fn(() => of({})),
      remove: vi.fn(() => of(undefined)),
    };
    const page = (items: object[]) => of({ items, page: 1, pageSize: 100, total: items.length });
    TestBed.configureTestingModule({
      imports: [AssignmentWeek],
      providers: [
        { provide: TripsService, useValue: trips },
        { provide: SelectedCompanyService, useValue: { companyId: signal<string | null>('c1') } },
        {
          provide: VehiclesService,
          useValue: {
            list: () =>
              page([
                { id: 'v1', plate: 'UFR-482-A', active: true },
                { id: 'v2', plate: 'UFR-517-B', active: true },
              ]),
          },
        },
        {
          provide: RoutesService,
          useValue: { list: () => page([{ id: 'r1', name: 'Norte', active: true }]) },
        },
      ],
    });
    const fixture = TestBed.createComponent(AssignmentWeek);
    return { fixture, el: fixture.nativeElement as HTMLElement, trips };
  }

  function button(el: HTMLElement, label: string): HTMLButtonElement {
    return [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === label)!;
  }

  it('shows a row per driver with the substitution and the free day noted', async () => {
    const { fixture, el } = setup();
    await fixture.whenStable();

    expect(el.querySelectorAll('tbody tr').length).toBe(2);
    expect(el.textContent).toContain('Sustituye a Marta Rivas');
    expect(el.textContent).toContain('Libre, la cubre Sofía Cano');
    expect(el.querySelector('.week__substitution')).not.toBeNull();
    expect(el.querySelector('.week-nav__range')?.textContent).toContain('26 oct');
  });

  it('moves to the next and previous week', async () => {
    const { fixture, el, trips } = setup();
    await fixture.whenStable();
    const today = trips.week.mock.calls[0] as unknown as [string];

    button(el, 'Semana siguiente').click();
    await fixture.whenStable();
    const next = trips.week.mock.calls[1] as unknown as [string];
    button(el, 'Semana anterior').click();
    await fixture.whenStable();

    expect((Date.parse(next[0]) - Date.parse(today[0])) / 86_400_000).toBe(7);
    expect((trips.week.mock.calls[2] as unknown as [string])[0]).toBe(today[0]);
  });

  it('creates the assignment of a free cell with the usual vehicle preselected', async () => {
    const { fixture, el, trips } = setup();
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('button[aria-label^="Asignar a Marta Rivas"]')!.click();
    await fixture.whenStable();

    const vehicle = el.querySelector('#trip-vehicle') as HTMLSelectElement;
    expect(vehicle.value).toBe('v1');
    const route = el.querySelector('#trip-route') as HTMLSelectElement;
    route.value = 'r1';
    route.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    el.querySelector('app-trip-form form')!.dispatchEvent(
      new Event('submit', { cancelable: true }),
    );
    await fixture.whenStable();

    expect(trips.create).toHaveBeenCalledWith(
      expect.objectContaining({ driverId: 'd1', vehicleId: 'v1', routeId: 'r1' }),
    );
    expect(trips.week).toHaveBeenCalledTimes(2);
  });

  it('frees a cell that has an assignment', async () => {
    const { fixture, el, trips } = setup();
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>(
      'button[aria-label^="Editar asignación de Sofía Cano"]',
    )!.click();
    await fixture.whenStable();
    button(el, 'Dejar libre').click();
    await fixture.whenStable();
    expect(trips.remove).not.toHaveBeenCalled();
    el.querySelector<HTMLButtonElement>('app-confirm-dialog .btn--danger')!.click();
    await fixture.whenStable();

    expect(trips.remove).toHaveBeenCalledWith('a1');
  });
});
