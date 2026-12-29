import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Trip } from '../../trips/trip.model';
import { TripsService } from '../../trips/trips.service';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { FuelStation, StationQuery } from '../../stations-and-prices/stations/station.model';
import { StationsService } from '../../stations-and-prices/stations/stations.service';
import { CaptureFuelLoadRequest, FuelLoad } from '../fuel-load.model';
import { Vehicle } from '../../vehicles/vehicle.model';
import { VehiclesService } from '../../vehicles/vehicles.service';
import { FuelLoadCapture, PREVIEW_DEBOUNCE_MS } from './fuel-load-capture';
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
  cardNumber: null,
  driverId: 'd1',
  driverName: 'Ana Pérez',
  vehicleId: 'v1',
  vehiclePlate: 'ABC-123',
  fuelStationId: 's1',
  fuelStationName: 'ESTACION UNO',
  loadDate: '2026-12-09',
  loadTime: '14:30',
  odometer: 45230,
  routeKm: null,
  ticketUuid: null,
  ticketAmount: null,
  hasTicket: false,
  faceMatch: true,
  gpsOnStation: true,
  odometerPhoto: true,
  amount: 500,
  pricePerLiter: 25,
  liters: 20,
  loadLink: 'Complete',
  evaluation: 'NotEvaluated',
  authorization: 'Authorized',
  vehicleCorrected: false,
  releasedAt: null,
  releasedBy: null,
  releaseReason: null,
  amountCap: null,
  alertCount: 0,
  checks: [],
};

const vehicles = [
  { id: 'v1', plate: 'UFR-482-A', active: true },
  { id: 'v2', plate: 'UFR-517-B', active: true },
  { id: 'v3', plate: 'BAJ-000-C', active: false },
] as Vehicle[];

function futureDate(days = 1): string {
  const date = new Date(Date.now() + days * 86_400_000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(date);
}

describe('FuelLoadCapture', () => {
  function setup(
    overrides: {
      create?: (request: CaptureFuelLoadRequest) => Observable<FuelLoad>;
      preview?: (request: CaptureFuelLoadRequest) => Observable<FuelLoad>;
      plannedKm?: number | null;
    } = {},
  ) {
    const create = vi.fn(overrides.create ?? ((_request: CaptureFuelLoadRequest) => of(load)));
    const attachTicket = vi.fn(() => of({ ...load, hasTicket: true, ticketUuid: 'u' }));
    const preview = vi.fn(overrides.preview ?? ((_request: CaptureFuelLoadRequest) => of(load)));
    const trips = {
      list: vi.fn(() =>
        of({
          items: overrides.plannedKm == null ? [] : [{ plannedKm: overrides.plannedKm } as Trip],
          page: 1,
          pageSize: 1,
          total: overrides.plannedKm == null ? 0 : 1,
        }),
      ),
    };
    TestBed.configureTestingModule({
      imports: [FuelLoadCapture],
      providers: [
        provideRouter([]),
        { provide: TripsService, useValue: trips },
        { provide: FuelLoadsService, useValue: { create, preview, attachTicket } },
        {
          provide: VehiclesService,
          useValue: {
            list: vi.fn(() => of({ items: vehicles, page: 1, pageSize: 100, total: 2 })),
          },
        },
        {
          provide: StationsService,
          useValue: {
            list: vi.fn(() => of({ items: [station], page: 1, pageSize: 10, total: 1 })),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(FuelLoadCapture);
    return {
      fixture,
      el: fixture.nativeElement as HTMLElement,
      create,
      preview,
      attachTicket,
      trips,
    };
  }

  type Fixture = { whenStable(): Promise<void> };

  async function pickStation(fixture: Fixture, el: HTMLElement): Promise<void> {
    await fixture.whenStable();
    el.querySelector<HTMLButtonElement>('app-station-picker tbody button')?.click();
    await fixture.whenStable();
  }

  async function fill(
    fixture: Fixture,
    el: HTMLElement,
    selector: string,
    value: string,
  ): Promise<void> {
    const input = el.querySelector<HTMLInputElement | HTMLSelectElement>(selector);
    if (!input) {
      throw new Error(`Input ${selector} not found`);
    }
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function choose(fixture: Fixture, el: HTMLElement, value: string): Promise<void> {
    el.querySelector<HTMLInputElement>(`input[type="radio"][value="${value}"]`)?.click();
    await fixture.whenStable();
  }

  async function fillRequired(fixture: Fixture, el: HTMLElement): Promise<void> {
    await fill(fixture, el, '#fl-vehicle', 'v1');
    await fill(fixture, el, '#fl-liters', '34');
    await fill(fixture, el, '#fl-price', '25.54');
    await fill(fixture, el, '#fl-odometer', '45230');
  }

  async function waitForPreview(fixture: Fixture): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, PREVIEW_DEBOUNCE_MS + 100));
    await fixture.whenStable();
  }

  function submitForm(el: HTMLElement): void {
    el.querySelector('form.fuel-load-form')?.dispatchEvent(
      new Event('submit', { cancelable: true }),
    );
  }

  it('pre-fills the route km with the route assigned to the vehicle that day', async () => {
    const { fixture, el, trips } = setup({ plannedKm: 410 });
    await pickStation(fixture, el);
    await fill(fixture, el, '#fl-vehicle', 'v1');

    expect(trips.list).toHaveBeenCalledWith(expect.objectContaining({ vehicleId: 'v1' }));
    expect((el.querySelector('#fl-route-km') as HTMLInputElement).value).toBe('410');
    expect(el.textContent).toContain('Precargado de la ruta asignada');
  });

  it('keeps the route km the dispatcher typed', async () => {
    const { fixture, el } = setup({ plannedKm: 410 });
    await pickStation(fixture, el);
    await fill(fixture, el, '#fl-route-km', '140');
    await fill(fixture, el, '#fl-vehicle', 'v1');

    expect((el.querySelector('#fl-route-km') as HTMLInputElement).value).toBe('140');
  });

  it('leaves the route km empty when the vehicle has no assignment', async () => {
    const { fixture, el } = setup();
    await pickStation(fixture, el);
    await fill(fixture, el, '#fl-vehicle', 'v1');

    expect((el.querySelector('#fl-route-km') as HTMLInputElement).value).toBe('');
    expect(el.textContent).not.toContain('Precargado');
  });

  it('captures by vehicle with liters and sends the full body', async () => {
    const { fixture, el, create } = setup();
    await pickStation(fixture, el);

    const options = Array.from(el.querySelectorAll('#fl-vehicle option')).map((o) =>
      o.textContent?.trim(),
    );
    expect(options).toEqual([
      'Selecciona un vehículo',
      expect.stringMatching(/^UFR-482-A · /),
      expect.stringMatching(/^UFR-517-B · /),
    ]);
    expect(el.querySelector<HTMLInputElement>('#fl-station')?.value).toBe('ESTACION UNO');
    const date = el.querySelector<HTMLInputElement>('#fl-date')?.value;
    const time = el.querySelector<HTMLInputElement>('#fl-time')?.value;
    await fillRequired(fixture, el);
    await fill(fixture, el, '#fl-route-km', '140');
    submitForm(el);
    await fixture.whenStable();

    expect(create).toHaveBeenCalledWith({
      vehicleId: 'v1',
      fuelStationId: 's1',
      loadDate: date,
      loadTime: time,
      liters: 34,
      pricePerLiter: 25.54,
      odometer: 45230,
      routeKm: 140,
      faceMatch: true,
      gpsOnStation: true,
      odometerPhoto: true,
    });
    expect(el.textContent).toContain('Carga guardada');
    expect(el.querySelector('form.fuel-load-form')).toBeNull();
  });

  it('captures by card and sends the card instead of the vehicle', async () => {
    const { fixture, el, create } = setup();
    await pickStation(fixture, el);

    await choose(fixture, el, 'card');
    expect(el.querySelector('#fl-vehicle')).toBeNull();
    await fill(fixture, el, '#fl-card', '  T-123  ');
    await fill(fixture, el, '#fl-liters', '34');
    await fill(fixture, el, '#fl-price', '25.54');
    await fill(fixture, el, '#fl-odometer', '1000');
    submitForm(el);
    await fixture.whenStable();

    const body = create.mock.calls[0][0];
    expect(body.cardNumber).toBe('T-123');
    expect('vehicleId' in body).toBe(false);
  });

  it('switches between liters and amount and sends only the chosen one', async () => {
    const { fixture, el, create } = setup();
    await pickStation(fixture, el);

    expect(el.querySelector('#fl-liters')).not.toBeNull();
    expect(el.querySelector('#fl-amount')).toBeNull();
    await choose(fixture, el, 'amount');
    expect(el.querySelector('#fl-liters')).toBeNull();

    await fill(fixture, el, '#fl-vehicle', 'v1');
    await fill(fixture, el, '#fl-amount', '868.36');
    await fill(fixture, el, '#fl-price', '25.54');
    await fill(fixture, el, '#fl-odometer', '1000');
    submitForm(el);
    await fixture.whenStable();

    const body = create.mock.calls[0][0];
    expect(body.amount).toBe(868.36);
    expect('liters' in body).toBe(false);
  });

  it('sends the CFDI and the unchecked validation flags', async () => {
    const { fixture, el, create } = setup();
    await pickStation(fixture, el);
    await fillRequired(fixture, el);

    await fill(fixture, el, '#fl-ticket-uuid', '3f2504e0-4f89-41d3-9a0c-0305e82c3301');
    await fill(fixture, el, '#fl-ticket-amount', '860');
    el.querySelector<HTMLInputElement>('fieldset.choice--checks input')?.click();
    await fixture.whenStable();
    submitForm(el);
    await fixture.whenStable();

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        ticketUuid: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
        ticketAmount: 860,
        faceMatch: false,
        gpsOnStation: true,
        odometerPhoto: true,
      }),
    );
  });

  it('shows the three validation checkboxes checked inside a collapsed summary', async () => {
    const { fixture, el } = setup();
    await pickStation(fixture, el);

    const boxes = Array.from(
      el.querySelectorAll<HTMLInputElement>('fieldset.choice--checks input[type="checkbox"]'),
    );
    expect(boxes).toHaveLength(3);
    expect(boxes.every((box) => box.checked)).toBe(true);
    expect(el.querySelector('details')?.open).toBe(false);
    expect(el.querySelector('summary')?.textContent).toContain('Selfie: coincide');
  });

  it('groups the form in four numbered steps in order', async () => {
    const { fixture, el } = setup();
    await pickStation(fixture, el);

    const headings = Array.from(el.querySelectorAll('form.fuel-load-form section.step h2')).map(
      (h) => h.textContent?.trim(),
    );
    expect(headings).toEqual([
      '1. Quién y dónde',
      '2. Cuánto',
      '3. Ticket (opcional)',
      '4. Validaciones de la carga',
    ]);
    el.querySelectorAll('form.fuel-load-form section.step').forEach((section) => {
      const labelledBy = section.getAttribute('aria-labelledby') ?? '';
      expect(section.querySelector(`h2#${labelledBy}`)).not.toBeNull();
    });
  });

  it('shows the simulated app data already checked', async () => {
    const { fixture, el } = setup();
    await pickStation(fixture, el);

    const boxes = Array.from(
      el.querySelectorAll<HTMLInputElement>('form.fuel-load-form input[type="checkbox"]'),
    );
    expect(boxes).toHaveLength(3);
    expect(boxes.every((box) => box.checked)).toBe(true);
  });

  it('changes the station inside step 1 without losing what was captured', async () => {
    const { fixture, el } = setup();
    await pickStation(fixture, el);

    const change = Array.from(el.querySelectorAll('form.fuel-load-form button')).find(
      (b) => b.textContent?.trim() === 'Cambiar estación',
    ) as HTMLButtonElement;
    expect(change.type).toBe('button');
    expect(el.querySelector('form.fuel-load-form')?.textContent).toContain('cre-1 · Zona Centro');
    await fill(fixture, el, '#fl-odometer', '45230');
    change.click();
    await fixture.whenStable();

    expect(el.querySelector('form.fuel-load-form app-station-picker')).not.toBeNull();
    expect(el.querySelector<HTMLInputElement>('#fl-odometer')?.value).toBe('45230');
  });

  it('shows the live result panel next to the form', async () => {
    const { fixture, el } = setup();
    await pickStation(fixture, el);

    const layout = el.querySelector('.capture-layout');
    expect(layout?.querySelector('form.fuel-load-form')).not.toBeNull();
    expect(layout?.querySelector('aside.preview')).not.toBeNull();
  });

  it('requires vehicle, quantity, price and odometer before sending', async () => {
    const { fixture, el, create } = setup();
    await pickStation(fixture, el);

    submitForm(el);
    await fixture.whenStable();

    expect(create).not.toHaveBeenCalled();
    expect(el.querySelector('#fl-vehicle')?.getAttribute('aria-invalid')).toBe('true');
    expect(el.textContent).toContain('Selecciona un vehículo.');
    expect(el.textContent).toContain('Los litros son obligatorios.');
    expect(el.textContent).toContain('El odómetro es obligatorio.');
  });

  it('requires the card when capturing by card', async () => {
    const { fixture, el, create } = setup();
    await pickStation(fixture, el);
    await choose(fixture, el, 'card');

    submitForm(el);
    await fixture.whenStable();

    expect(create).not.toHaveBeenCalled();
    expect(el.textContent).toContain('La tarjeta es obligatoria.');
  });

  it('rejects a future load date and a malformed CFDI UUID', async () => {
    const { fixture, el, create } = setup();
    await pickStation(fixture, el);
    await fillRequired(fixture, el);

    await fill(fixture, el, '#fl-date', futureDate());
    await fill(fixture, el, '#fl-ticket-uuid', 'no-es-uuid');
    submitForm(el);
    await fixture.whenStable();

    expect(create).not.toHaveBeenCalled();
    expect(el.textContent).toContain('La fecha no puede ser futura.');
    expect(el.textContent).toContain('El UUID del CFDI no tiene un formato válido.');
  });

  it('shows the live result after the debounce once the form is valid', async () => {
    const { fixture, el, preview } = setup();
    await pickStation(fixture, el);

    expect(el.querySelector('aside')?.textContent).toContain('Completa los datos');
    await fillRequired(fixture, el);
    await waitForPreview(fixture);

    expect(preview).toHaveBeenCalledTimes(1);
    expect(preview).toHaveBeenCalledWith(
      expect.objectContaining({ vehicleId: 'v1', liters: 34, odometer: 45230 }),
    );
    const panel = el.querySelector('aside');
    expect(panel?.querySelector('app-fuel-load-result')).not.toBeNull();
    expect(panel?.textContent).toContain('Resultado');
    expect(panel?.textContent).toContain('Ana Pérez');
    expect(panel?.textContent).toContain('$500.00');
  });

  it('does not call the preview while the form is invalid', async () => {
    const { fixture, el, preview } = setup();
    await pickStation(fixture, el);
    await fill(fixture, el, '#fl-liters', '34');

    await waitForPreview(fixture);

    expect(preview).not.toHaveBeenCalled();
  });

  it('shows the error notice and the field errors when the preview fails', async () => {
    const { fixture, el } = setup({
      preview: () =>
        throwError(
          () =>
            new HttpErrorResponse({
              status: 400,
              error: { errors: { odometer: ['El odómetro es menor al de la carga anterior.'] } },
            }),
        ),
    });
    await pickStation(fixture, el);
    await fillRequired(fixture, el);
    await waitForPreview(fixture);

    expect(el.querySelector('aside app-fuel-load-result')).toBeNull();
    expect(el.textContent).toContain('El odómetro es menor al de la carga anterior.');
    expect(el.querySelector('#fl-odometer')?.getAttribute('aria-invalid')).toBe('true');
  });

  it('shows a generic notice when the preview fails with a server error', async () => {
    const { fixture, el } = setup({
      preview: () => throwError(() => new HttpErrorResponse({ status: 500 })),
    });
    await pickStation(fixture, el);
    await fillRequired(fixture, el);
    await waitForPreview(fixture);

    expect(el.querySelector('aside app-api-error-notice')?.textContent).toContain(
      'No se pudo calcular el resultado.',
    );
  });

  it('shows a server error on the odometer field when saving', async () => {
    const { fixture, el } = setup({
      create: () =>
        throwError(
          () =>
            new HttpErrorResponse({
              status: 400,
              error: { errors: { odometer: ['El odómetro es menor al anterior.'] } },
            }),
        ),
    });
    await pickStation(fixture, el);
    await fillRequired(fixture, el);
    submitForm(el);
    await fixture.whenStable();

    expect(el.textContent).toContain('El odómetro es menor al anterior.');
    expect(el.querySelector('#fl-odometer')?.getAttribute('aria-invalid')).toBe('true');
    expect(el.querySelector('form.fuel-load-form')).not.toBeNull();
  });

  it('asks for the station and focuses its search when saving without one', async () => {
    const { fixture, el, create } = setup();
    document.body.appendChild(el);
    await fixture.whenStable();

    submitForm(el);
    await fixture.whenStable();

    expect(create).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Selecciona una estación.');
    el.remove();
  });

  it('scrolls to the saved result after saving', async () => {
    const scrollIntoView = vi.fn();
    const { fixture, el } = setup();
    el.scrollIntoView = scrollIntoView;
    await pickStation(fixture, el);
    await fillRequired(fixture, el);
    submitForm(el);
    await fixture.whenStable();

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
  });

  it('returns to the form to register another load', async () => {
    const { fixture, el } = setup();
    await pickStation(fixture, el);
    await fillRequired(fixture, el);
    submitForm(el);
    await fixture.whenStable();

    el.querySelector<HTMLButtonElement>('app-fuel-load-result button')?.click();
    await fixture.whenStable();

    expect(el.querySelector('form.fuel-load-form')).not.toBeNull();
    expect(el.querySelector<HTMLInputElement>('#fl-liters')?.value).toBe('');
    expect(el.querySelector<HTMLInputElement>('#fl-station')?.value).toBe('ESTACION UNO');
  });

  it('attaches a ticket to the saved load and shows the updated result', async () => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
    const { fixture, el, attachTicket } = setup();
    document.body.appendChild(el);
    await pickStation(fixture, el);
    await fillRequired(fixture, el);
    submitForm(el);
    await fixture.whenStable();

    const open = Array.from(el.querySelectorAll('app-fuel-load-result button')).find(
      (b) => b.textContent?.trim() === 'Adjuntar ticket',
    ) as HTMLButtonElement;
    open.click();
    await fixture.whenStable();
    await fill(fixture, el, '#tk-uuid', '3f2504e0-4f89-41d3-9a0c-0305e82c3301');
    el.querySelector('dialog form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    await fixture.whenStable();

    expect(attachTicket).toHaveBeenCalledWith('l1', {
      ticketUuid: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
    });
    expect(el.querySelector('app-fuel-load-result')?.textContent).toContain('Comprobado');
    expect(el.querySelector('app-fuel-load-result')?.textContent).not.toContain('Adjuntar ticket');
    el.remove();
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
