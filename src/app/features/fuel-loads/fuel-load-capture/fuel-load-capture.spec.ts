import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { FuelStation, StationQuery } from '../../stations-and-prices/stations/station.model';
import { StationsService } from '../../stations-and-prices/stations/stations.service';
import { FuelLoad } from '../fuel-load.model';
import { FuelLoadCapture } from './fuel-load-capture';
import { FuelLoadsService } from '../fuel-loads.service';
import { StationPicker } from '../station-picker/station-picker';

registerLocaleData(localeEsMx);

const station: FuelStation = {
  id: 's1',
  placeId: 'place-1',
  creId: 'cre-1',
  name: 'ESTACION UNO',
  latitude: null,
  longitude: null,
  stateId: 'st1',
  stateName: 'Jalisco',
  municipalityId: 'm1',
  municipalityName: 'Guadalajara',
  zoneName: 'Zona Centro',
  origin: 'Cne',
};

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
  liters: 20,
  loadLink: 'Complete',
  evaluation: 'NotEvaluated',
  checks: [],
};

function futureDate(days = 1): string {
  const date = new Date(Date.now() + days * 86_400_000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(date);
}

describe('FuelLoadCapture', () => {
  function setup(create = vi.fn(() => of(load))) {
    TestBed.configureTestingModule({
      imports: [FuelLoadCapture],
      providers: [
        provideRouter([]),
        { provide: FuelLoadsService, useValue: { create } },
        {
          provide: StationsService,
          useValue: {
            list: vi.fn(() => of({ items: [station], page: 1, pageSize: 10, total: 1 })),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(FuelLoadCapture);
    return { fixture, el: fixture.nativeElement as HTMLElement, create };
  }

  async function pickStation(
    fixture: { whenStable(): Promise<void> },
    el: HTMLElement,
  ): Promise<void> {
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('app-station-picker tbody button')?.click();
    await fixture.whenStable();
  }

  async function fill(
    fixture: { whenStable(): Promise<void> },
    el: HTMLElement,
    selector: string,
    value: string,
  ): Promise<void> {
    const input = el.querySelector<HTMLInputElement>(selector);
    if (!input) {
      throw new Error(`Input ${selector} not found`);
    }
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  function submitForm(el: HTMLElement): void {
    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  it('creates a load and shows what was saved', async () => {
    const { fixture, el, create } = setup();
    await pickStation(fixture, el);

    expect(el.querySelector<HTMLInputElement>('#fl-station')?.value).toBe('ESTACION UNO');
    const date = el.querySelector<HTMLInputElement>('#fl-date')?.value;
    await fill(fixture, el, '#fl-card', '  T-123  ');
    await fill(fixture, el, '#fl-amount', '500');
    await fill(fixture, el, '#fl-price', '25');
    submitForm(el);
    await fixture.whenStable();

    expect(create).toHaveBeenCalledWith({
      cardNumber: 'T-123',
      fuelStationId: 's1',
      loadDate: date,
      amount: 500,
      pricePerLiter: 25,
    });
    expect(el.textContent).toContain('Carga guardada');
    expect(el.querySelector('form')).toBeNull();
  });

  it('requires the card before sending', async () => {
    const { fixture, el, create } = setup();
    await pickStation(fixture, el);

    submitForm(el);
    await fixture.whenStable();

    expect(create).not.toHaveBeenCalled();
    expect(el.querySelector('#fl-card')?.getAttribute('aria-invalid')).toBe('true');
    expect(el.textContent).toContain('La tarjeta es obligatoria.');
  });

  it('rejects a future load date', async () => {
    const { fixture, el, create } = setup();
    await pickStation(fixture, el);

    await fill(fixture, el, '#fl-date', futureDate());
    submitForm(el);
    await fixture.whenStable();

    expect(create).not.toHaveBeenCalled();
    expect(el.textContent).toContain('La fecha no puede ser futura.');
  });

  it('shows a server error on the card field', async () => {
    const create = vi.fn(() =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { errors: { cardNumber: ['La tarjeta no está registrada.'] } },
          }),
      ),
    );
    const { fixture, el } = setup(create);
    await pickStation(fixture, el);
    await fill(fixture, el, '#fl-card', 'T-999');
    await fill(fixture, el, '#fl-amount', '500');
    await fill(fixture, el, '#fl-price', '25');
    submitForm(el);
    await fixture.whenStable();

    expect(el.textContent).toContain('La tarjeta no está registrada.');
    expect(el.querySelector('#fl-card')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('returns to the form to register another load', async () => {
    const { fixture, el } = setup();
    await pickStation(fixture, el);
    await fill(fixture, el, '#fl-card', 'T-123');
    await fill(fixture, el, '#fl-amount', '500');
    await fill(fixture, el, '#fl-price', '25');
    submitForm(el);
    await fixture.whenStable();

    el.querySelector<HTMLButtonElement>('app-fuel-load-result button')?.click();
    await fixture.whenStable();

    expect(el.querySelector('form')).not.toBeNull();
    expect(el.querySelector<HTMLInputElement>('#fl-card')?.value).toBe('');
    expect(el.querySelector<HTMLInputElement>('#fl-station')?.value).toBe('ESTACION UNO');
  });
});

describe('StationPicker', () => {
  it('lists stations and emits the chosen one', async () => {
    const list = vi.fn((_query: StationQuery) =>
      of({ items: [station], page: 1, pageSize: 10, total: 1 }),
    );
    TestBed.configureTestingModule({
      imports: [StationPicker],
      providers: [{ provide: StationsService, useValue: { list } }],
    });
    const fixture = TestBed.createComponent(StationPicker);
    let picked: FuelStation | null = null;
    fixture.componentInstance.picked.subscribe((value) => (picked = value));
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(list.mock.calls[0][0]).toMatchObject({ page: 1, pageSize: 10 });
    expect(el.textContent).toContain('ESTACION UNO');
    el.querySelector<HTMLButtonElement>('tbody button')?.click();
    expect(picked).toEqual(station);
  });
});
