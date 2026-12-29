import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { ClientSettings } from '../../../shared/models/client-settings.model';
import { UpdateClientSettingsRequest } from '../client.model';
import { ClientsService } from '../clients.service';
import { ClientSettingsForm } from './client-settings-form';

const SETTINGS: ClientSettings = {
  clientId: 'c1',
  clientName: 'Empresa A',
  performanceTolerancePercent: 20,
  priceTolerancePercent: 5,
  defaultKmPerDay: 120,
  splittingWindowHours: 2,
  restrictedHoursStart: 22,
  restrictedHoursEnd: 6,
  capMarginPercent: 10,
  defaultDistanceKm: 300,
  ticketDeadlineDays: 5,
  ticketAmountTolerancePercent: 1,
  identityMode: 'Blocking',
  amountCapMode: 'Blocking',
  gpsMode: 'Informative',
  odometerPhotoMode: 'Informative',
  allowTollRoads: true,
  fixedPricePerLiter: null,
  deviationMarginPercent: 10,
  updatedAt: null,
  updatedBy: null,
};

const AUTH_BODY = {
  capMarginPercent: 10,
  defaultDistanceKm: 300,
  ticketDeadlineDays: 5,
  ticketAmountTolerancePercent: 1,
  identityMode: 'Blocking',
  amountCapMode: 'Blocking',
  gpsMode: 'Informative',
  odometerPhotoMode: 'Informative',
  allowTollRoads: true,
  fixedPricePerLiter: null,
  deviationMarginPercent: 10,
};

describe('ClientSettingsForm', () => {
  afterEach(() => vi.restoreAllMocks());

  function setup(
    getSettings: () => ReturnType<ClientsService['getSettings']> = () => of(SETTINGS),
  ) {
    const service = {
      getSettings: vi.fn(getSettings),
      updateSettings: vi.fn((_clientId: string, request: UpdateClientSettingsRequest) => {
        const updated: ClientSettings = {
          ...SETTINGS,
          performanceTolerancePercent:
            request.performanceTolerancePercent ?? SETTINGS.performanceTolerancePercent,
          priceTolerancePercent: request.priceTolerancePercent ?? SETTINGS.priceTolerancePercent,
          defaultKmPerDay: request.defaultKmPerDay ?? SETTINGS.defaultKmPerDay,
          splittingWindowHours: request.splittingWindowHours ?? SETTINGS.splittingWindowHours,
          restrictedHoursStart: request.restrictedHoursStart ?? SETTINGS.restrictedHoursStart,
          restrictedHoursEnd: request.restrictedHoursEnd ?? SETTINGS.restrictedHoursEnd,
          capMarginPercent: request.capMarginPercent ?? SETTINGS.capMarginPercent,
          defaultDistanceKm: request.defaultDistanceKm ?? SETTINGS.defaultDistanceKm,
          ticketDeadlineDays: request.ticketDeadlineDays ?? SETTINGS.ticketDeadlineDays,
          ticketAmountTolerancePercent:
            request.ticketAmountTolerancePercent ?? SETTINGS.ticketAmountTolerancePercent,
          identityMode: request.identityMode,
          amountCapMode: request.amountCapMode,
          gpsMode: request.gpsMode,
          odometerPhotoMode: request.odometerPhotoMode,
          allowTollRoads: request.allowTollRoads ?? SETTINGS.allowTollRoads,
          fixedPricePerLiter: request.fixedPricePerLiter ?? null,
          deviationMarginPercent: request.deviationMarginPercent ?? SETTINGS.deviationMarginPercent,
          updatedAt: '2026-12-09T10:00:00Z',
          updatedBy: 'sin-autenticar',
        };
        return of(updated);
      }),
    };
    TestBed.configureTestingModule({
      imports: [ClientSettingsForm],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'c1' }) } },
        },
        { provide: ClientsService, useValue: service },
      ],
    });
    const fixture = TestBed.createComponent(ClientSettingsForm);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, service };
  }

  async function load(fixture: ComponentFixture<ClientSettingsForm>): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function fill(
    fixture: ComponentFixture<ClientSettingsForm>,
    input: HTMLInputElement,
    value: string,
  ): Promise<void> {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  function submitForm(el: HTMLElement): void {
    el.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  function input(el: HTMLElement, fieldId: string): HTMLInputElement {
    return el.querySelector(`#${fieldId}`) as HTMLInputElement;
  }

  it('loads the six parameters of the client', async () => {
    const { fixture, el } = setup();
    await load(fixture);

    expect(el.textContent).toContain('Parámetros de Empresa A');
    expect(input(el, 'client-performance-tolerance').value).toBe('20');
    expect(input(el, 'client-price-tolerance').value).toBe('5');
    expect(input(el, 'client-default-km').value).toBe('120');
    expect(input(el, 'client-splitting-window').value).toBe('2');
    expect(input(el, 'client-restricted-start').value).toBe('22');
    expect(input(el, 'client-restricted-end').value).toBe('6');
    expect(el.textContent).toContain('Dos cargas del mismo vehículo dentro de este lapso');
    expect(el.textContent).toContain('Si el inicio es mayor que el fin');
  });

  function select(el: HTMLElement, fieldId: string): HTMLSelectElement {
    return el.querySelector(`#${fieldId}`) as HTMLSelectElement;
  }

  it('loads the authorization controls group with hints and mode options', async () => {
    const { fixture, el } = setup();
    await load(fixture);

    expect(Array.from(el.querySelectorAll('legend')).map((l) => l.textContent?.trim())).toEqual([
      'Controles de consumo y comprobación',
      'Controles de autorización',
      'Rutas',
    ]);
    expect(input(el, 'client-cap-margin').value).toBe('10');
    expect(input(el, 'client-default-distance').value).toBe('300');
    expect(select(el, 'client-identity-mode').value).toBe('Blocking');
    expect(select(el, 'client-cap-mode').value).toBe('Blocking');
    expect(select(el, 'client-gps-mode').value).toBe('Informative');
    expect(select(el, 'client-photo-mode').value).toBe('Informative');
    expect(
      Array.from(select(el, 'client-gps-mode').options).map((o) => o.textContent?.trim()),
    ).toEqual(['Bloqueante', 'Informativo']);
    expect(el.textContent).toContain('Margen del monto tope (%)');
    expect(el.textContent).toContain('Se suma al precio de referencia para calcular el tope');
    expect(el.textContent).toContain('Se usa cuando la carga no tiene ruta ni días');
    expect(el.textContent).toContain('Modo · Foto del odómetro');
    expect(el.textContent).toContain('«Bloqueante» deja la carga no autorizada');
  });

  it('sends the edited cap margin, distance and modes', async () => {
    const { fixture, el, service } = setup();
    await load(fixture);

    await fill(fixture, input(el, 'client-cap-margin'), '12.5');
    await fill(fixture, input(el, 'client-default-distance'), '450.5');
    const gps = select(el, 'client-gps-mode');
    gps.value = 'Blocking';
    gps.dispatchEvent(new Event('input'));
    gps.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    submitForm(el);
    await fixture.whenStable();

    expect(service.updateSettings).toHaveBeenCalledWith(
      'c1',
      expect.objectContaining({
        capMarginPercent: 12.5,
        defaultDistanceKm: 450.5,
        gpsMode: 'Blocking',
        identityMode: 'Blocking',
      }),
    );
  });

  it('rejects a cap margin outside 0..100 and a distance not positive or above the maximum', async () => {
    const { fixture, el, service } = setup();
    await load(fixture);

    await fill(fixture, input(el, 'client-cap-margin'), '101');
    await fill(fixture, input(el, 'client-default-distance'), '0');
    submitForm(el);
    await fixture.whenStable();
    expect(el.textContent).toContain('El margen del monto tope debe estar entre 0 y 100.');
    expect(el.textContent).toContain('La distancia por defecto debe ser mayor que cero.');

    await fill(fixture, input(el, 'client-default-distance'), '10000');
    submitForm(el);
    await fixture.whenStable();
    expect(el.textContent).toContain('no puede ser mayor que 9,999.99 km.');
    expect(service.updateSettings).not.toHaveBeenCalled();
  });

  it('sends the ticket parameters and labels them with their hints', async () => {
    const { fixture, el, service } = setup();
    await load(fixture);

    expect(el.textContent).toContain('Plazo de comprobación (días)');
    expect(el.textContent).toContain('Días después de la carga para subir el ticket');
    expect(el.textContent).toContain('Tolerancia del monto del ticket (%)');
    expect(el.textContent).toContain('Diferencia permitida entre el ticket y el cargo');
    expect(input(el, 'client-ticket-deadline').value).toBe('5');

    await fill(fixture, input(el, 'client-ticket-deadline'), '10');
    await fill(fixture, input(el, 'client-ticket-tolerance'), '2.5');
    submitForm(el);
    await fixture.whenStable();

    expect(service.updateSettings).toHaveBeenCalledWith(
      'c1',
      expect.objectContaining({ ticketDeadlineDays: 10, ticketAmountTolerancePercent: 2.5 }),
    );
  });

  it('rejects a ticket deadline outside 1..90 or fractional and a tolerance above 100', async () => {
    const { fixture, el, service } = setup();
    await load(fixture);

    await fill(fixture, input(el, 'client-ticket-deadline'), '91');
    await fill(fixture, input(el, 'client-ticket-tolerance'), '101');
    submitForm(el);
    await fixture.whenStable();
    expect(el.textContent).toContain('El plazo de comprobación debe estar entre 1 y 90 días.');
    expect(el.textContent).toContain(
      'La tolerancia del monto del ticket debe estar entre 0 y 100.',
    );

    await fill(fixture, input(el, 'client-ticket-deadline'), '2.5');
    submitForm(el);
    await fixture.whenStable();
    expect(el.textContent).toContain('El plazo de comprobación debe ser un número entero.');
    expect(service.updateSettings).not.toHaveBeenCalled();
  });

  it('shows 400 errors of the authorization fields on their fields', async () => {
    const { fixture, el, service } = setup();
    service.updateSettings.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: {
              errors: {
                capMarginPercent: ['El margen no es válido.'],
                gpsMode: ['El modo no es válido.'],
              },
            },
          }),
      ),
    );
    await load(fixture);

    submitForm(el);
    await fixture.whenStable();

    expect(el.querySelector('#client-cap-margin-error')?.textContent).toContain(
      'El margen no es válido.',
    );
    expect(el.querySelector('#client-gps-mode-error')?.textContent).toContain(
      'El modo no es válido.',
    );
    expect(el.querySelector('app-api-error-notice')).toBeNull();
  });

  it('sends the edited values and confirms the save', async () => {
    const { fixture, el, service } = setup();
    await load(fixture);

    await fill(fixture, input(el, 'client-price-tolerance'), '8');
    submitForm(el);
    await fixture.whenStable();

    expect(service.updateSettings).toHaveBeenCalledWith('c1', {
      performanceTolerancePercent: 20,
      priceTolerancePercent: 8,
      defaultKmPerDay: 120,
      splittingWindowHours: 2,
      restrictedHoursStart: 22,
      restrictedHoursEnd: 6,
      ...AUTH_BODY,
    });
    expect(input(el, 'client-price-tolerance').value).toBe('8');
    expect(el.textContent).toContain('Parámetros guardados.');
  });

  it('rejects tolerances outside 0..100 and km per day not positive', async () => {
    const { fixture, el, service } = setup();
    await load(fixture);

    await fill(fixture, input(el, 'client-performance-tolerance'), '101');
    await fill(fixture, input(el, 'client-price-tolerance'), '-1');
    await fill(fixture, input(el, 'client-default-km'), '0');
    submitForm(el);
    await fixture.whenStable();

    expect(service.updateSettings).not.toHaveBeenCalled();
    expect(el.textContent).toContain('La tolerancia de rendimiento debe estar entre 0 y 100.');
    expect(el.textContent).toContain('La tolerancia de precio debe estar entre 0 y 100.');
    expect(el.textContent).toContain('Los km por día por defecto deben ser mayores que cero.');
  });

  it('rejects km per day above the maximum', async () => {
    const { fixture, el, service } = setup();
    await load(fixture);

    await fill(fixture, input(el, 'client-default-km'), '1000000');
    submitForm(el);
    await fixture.whenStable();

    expect(service.updateSettings).not.toHaveBeenCalled();
    expect(el.textContent).toContain('no pueden ser mayores que 999,999.99.');
  });

  it('sends the edited splitting window and restricted hours', async () => {
    const { fixture, el, service } = setup();
    await load(fixture);

    await fill(fixture, input(el, 'client-splitting-window'), '1.5');
    await fill(fixture, input(el, 'client-restricted-start'), '23');
    await fill(fixture, input(el, 'client-restricted-end'), '5');
    submitForm(el);
    await fixture.whenStable();

    expect(service.updateSettings).toHaveBeenCalledWith('c1', {
      performanceTolerancePercent: 20,
      priceTolerancePercent: 5,
      defaultKmPerDay: 120,
      splittingWindowHours: 1.5,
      restrictedHoursStart: 23,
      restrictedHoursEnd: 5,
      ...AUTH_BODY,
    });
  });

  it('rejects a splitting window that is not positive or above 168 hours', async () => {
    const { fixture, el, service } = setup();
    await load(fixture);

    await fill(fixture, input(el, 'client-splitting-window'), '0');
    submitForm(el);
    await fixture.whenStable();
    expect(el.textContent).toContain('La ventana de fraccionamiento debe ser mayor que cero.');

    await fill(fixture, input(el, 'client-splitting-window'), '168.5');
    submitForm(el);
    await fixture.whenStable();
    expect(el.textContent).toContain('no puede ser mayor que 168 horas.');
    expect(service.updateSettings).not.toHaveBeenCalled();
  });

  it('rejects restricted hours outside 0..23 or not whole', async () => {
    const { fixture, el, service } = setup();
    await load(fixture);

    await fill(fixture, input(el, 'client-restricted-start'), '24');
    await fill(fixture, input(el, 'client-restricted-end'), '5.5');
    submitForm(el);
    await fixture.whenStable();

    expect(service.updateSettings).not.toHaveBeenCalled();
    expect(el.textContent).toContain('La hora debe estar entre 0 y 23.');
    expect(el.textContent).toContain('La hora debe ser un número entero.');
  });

  it('shows 400 errors of the new fields on their fields', async () => {
    const { fixture, el, service } = setup();
    service.updateSettings.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: {
              errors: {
                splittingWindowHours: ['La ventana no es válida.'],
                restrictedHoursEnd: ['La hora no es válida.'],
              },
            },
          }),
      ),
    );
    await load(fixture);

    submitForm(el);
    await fixture.whenStable();

    expect(el.querySelector('#client-splitting-window-error')?.textContent).toContain(
      'La ventana no es válida.',
    );
    expect(el.querySelector('#client-restricted-end-error')?.textContent).toContain(
      'La hora no es válida.',
    );
    expect(el.querySelector('app-api-error-notice')).toBeNull();
  });

  it('shows 400 field errors on their fields', async () => {
    const { fixture, el, service } = setup();
    service.updateSettings.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { errors: { priceTolerancePercent: ['La tolerancia no es válida.'] } },
          }),
      ),
    );
    await load(fixture);

    submitForm(el);
    await fixture.whenStable();

    expect(el.querySelector('#client-price-tolerance-error')?.textContent).toContain(
      'La tolerancia no es válida.',
    );
    expect(el.querySelector('app-api-error-notice')).toBeNull();
  });

  it('hides the confirmation when the user edits again', async () => {
    const { fixture, el } = setup();
    await load(fixture);

    await fill(fixture, input(el, 'client-price-tolerance'), '8');
    submitForm(el);
    await fixture.whenStable();
    expect(el.textContent).toContain('Parámetros guardados.');

    await fill(fixture, input(el, 'client-price-tolerance'), '9');
    fixture.detectChanges();

    expect(el.textContent).not.toContain('Parámetros guardados.');
  });

  it('shows the API error when saving fails on the server', async () => {
    const { fixture, el, service } = setup();
    service.updateSettings.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 500, error: { detail: 'Falló el guardado.' } }),
      ),
    );
    await load(fixture);

    submitForm(el);
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain('Falló el guardado.');
  });

  it('shows an error when the parameters cannot be loaded', async () => {
    const { fixture, el } = setup(() => throwError(() => new HttpErrorResponse({ status: 404 })));
    await load(fixture);

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'No se pudieron cargar los parámetros del cliente.',
    );
    expect(el.querySelector('form')).toBeNull();
  });

  it('disables Guardar while the request is in flight', async () => {
    const { fixture, el, service } = setup();
    const pending = new Subject<ClientSettings>();
    service.updateSettings.mockReturnValue(pending);
    await load(fixture);

    submitForm(el);
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();

    expect(el.querySelector<HTMLButtonElement>('button[type=submit]')?.disabled).toBe(true);
    submitForm(el);
    expect(service.updateSettings).toHaveBeenCalledTimes(1);
  });
});
