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
  loadTime: '14:30',
  odometer: 45230,
  routeKm: 140,
  ticketUuid: null,
  ticketAmount: null,
  hasTicket: false,
  faceMatch: true,
  gpsOnStation: true,
  odometerPhoto: true,
  amount: 500,
  pricePerLiter: 25,
  liters: 1234.5,
  loadLink: 'Complete',
  evaluation: 'NotEvaluated',
  authorization: 'Authorized',
  vehicleCorrected: false,
  releasedAt: null,
  releasedBy: null,
  releaseReason: null,
  amountCap: null,
  alertCount: 0,
  checks: [
    {
      control: 'TankCapacity',
      id: 'check-1',
      reviewStatus: 'Open' as const,
      reviewReason: null,
      reviewNote: null,
      reviewedAt: null,
      reviewedBy: null,
      reviewable: false,
      result: 'NotEvaluated',
      severity: null,
      reason: 'Control aún no disponible.',
      formula: null,
      values: [],
    },
    {
      control: 'FuelPrice',
      id: 'check-1',
      reviewStatus: 'Open' as const,
      reviewReason: null,
      reviewNote: null,
      reviewedAt: null,
      reviewedBy: null,
      reviewable: false,
      result: 'NotEvaluated',
      severity: null,
      reason: 'Control aún no disponible.',
      formula: null,
      values: [],
    },
    {
      control: 'ExpectedConsumption',
      id: 'check-1',
      reviewStatus: 'Open' as const,
      reviewReason: null,
      reviewNote: null,
      reviewedAt: null,
      reviewedBy: null,
      reviewable: false,
      result: 'NotEvaluated',
      severity: null,
      reason: 'Control aún no disponible.',
      formula: null,
      values: [],
    },
    {
      control: 'OdometerConsistency',
      id: 'check-1',
      reviewStatus: 'Open' as const,
      reviewReason: null,
      reviewNote: null,
      reviewedAt: null,
      reviewedBy: null,
      reviewable: false,
      result: 'NotEvaluated',
      severity: null,
      reason: 'Carga anterior a este control.',
      formula: null,
      values: [],
    },
    {
      control: 'ActualYield',
      id: 'check-1',
      reviewStatus: 'Open' as const,
      reviewReason: null,
      reviewNote: null,
      reviewedAt: null,
      reviewedBy: null,
      reviewable: false,
      result: 'NotEvaluated',
      severity: null,
      reason: 'Carga anterior a este control.',
      formula: null,
      values: [],
    },
    {
      control: 'Splitting',
      id: 'check-1',
      reviewStatus: 'Open' as const,
      reviewReason: null,
      reviewNote: null,
      reviewedAt: null,
      reviewedBy: null,
      reviewable: false,
      result: 'NotEvaluated',
      severity: null,
      reason: 'Carga anterior a este control.',
      formula: null,
      values: [],
    },
    {
      control: 'Schedule',
      id: 'check-1',
      reviewStatus: 'Open' as const,
      reviewReason: null,
      reviewNote: null,
      reviewedAt: null,
      reviewedBy: null,
      reviewable: false,
      result: 'NotEvaluated',
      severity: null,
      reason: 'Carga anterior a este control.',
      formula: null,
      values: [],
    },
    {
      control: 'Identity',
      id: 'check-1',
      reviewStatus: 'Open' as const,
      reviewReason: null,
      reviewNote: null,
      reviewedAt: null,
      reviewedBy: null,
      reviewable: false,
      result: 'NotEvaluated',
      severity: null,
      reason: 'Carga anterior a este control.',
      formula: null,
      values: [],
    },
    {
      control: 'Gps',
      id: 'check-1',
      reviewStatus: 'Open' as const,
      reviewReason: null,
      reviewNote: null,
      reviewedAt: null,
      reviewedBy: null,
      reviewable: false,
      result: 'NotEvaluated',
      severity: null,
      reason: 'Carga anterior a este control.',
      formula: null,
      values: [],
    },
    {
      control: 'OdometerPhoto',
      id: 'check-1',
      reviewStatus: 'Open' as const,
      reviewReason: null,
      reviewNote: null,
      reviewedAt: null,
      reviewedBy: null,
      reviewable: false,
      result: 'NotEvaluated',
      severity: null,
      reason: 'Carga anterior a este control.',
      formula: null,
      values: [],
    },
    {
      control: 'AmountCap',
      id: 'check-1',
      reviewStatus: 'Open' as const,
      reviewReason: null,
      reviewNote: null,
      reviewedAt: null,
      reviewedBy: null,
      reviewable: false,
      result: 'NotEvaluated',
      severity: null,
      reason: 'Carga anterior a este control.',
      formula: null,
      values: [],
    },
    {
      control: 'TicketDuplicate',
      id: 'check-1',
      reviewStatus: 'Open' as const,
      reviewReason: null,
      reviewNote: null,
      reviewedAt: null,
      reviewedBy: null,
      reviewable: false,
      result: 'NotEvaluated',
      severity: null,
      reason: 'La carga no tiene ticket.',
      formula: null,
      values: [],
    },
    {
      control: 'TicketAmount',
      id: 'check-1',
      reviewStatus: 'Open' as const,
      reviewReason: null,
      reviewNote: null,
      reviewedAt: null,
      reviewedBy: null,
      reviewable: false,
      result: 'NotEvaluated',
      severity: null,
      reason: 'La carga no tiene ticket.',
      formula: null,
      values: [],
    },
    {
      control: 'TicketDeadline',
      id: 'check-1',
      reviewStatus: 'Open' as const,
      reviewReason: null,
      reviewNote: null,
      reviewedAt: null,
      reviewedBy: null,
      reviewable: false,
      result: 'NotEvaluated',
      severity: null,
      reason: 'Pendiente de comprobar. Vence el 15/12/2026.',
      formula: null,
      values: [],
    },
  ],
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

  it('shows time, odometer, route, ticket state and the validation flags', () => {
    const { el } = setup({ faceMatch: false });

    const text = el.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(text).toContain('14:30');
    expect(text).toContain('45,230 km');
    expect(text).toContain('140 km');
    expect(text).toContain('Pendiente');
    expect(text).toContain('La selfie coincide: No');
    expect(text).toContain('Ubicación en la gasolinera: Sí');
  });

  it('shows the CFDI and the proven ticket', () => {
    const { el } = setup({
      ticketUuid: '3F2504E0-4F89-41D3-9A0C-0305E82C3301',
      ticketAmount: 868.36,
      hasTicket: true,
    });

    const text = el.textContent?.replace(/\s+/g, ' ') ?? '';
    expect(text).toContain('3F2504E0-4F89-41D3-9A0C-0305E82C3301 · $868.36');
    expect(text).toContain('Comprobado');
  });

  it('shows a card-less load without the card row', () => {
    const { el } = setup({ cardNumber: null });

    expect(el.textContent).not.toContain('Tarjeta');
  });

  it('as a preview shows a preview heading and no repeat button', () => {
    const fixture = TestBed.createComponent(FuelLoadResult);
    fixture.componentRef.setInput('load', load);
    fixture.componentRef.setInput('preview', true);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('h2')?.textContent).toContain('Resultado');
    expect(el.textContent).not.toContain('Carga guardada');
    expect(el.querySelector('.result__heading button')).toBeNull();
  });

  it('lists the fourteen controls with their state and the visible reason', () => {
    const { el } = setup();

    const items = Array.from(el.querySelectorAll('.result__check'));
    expect(items.map((i) => i.querySelector('.result__check-name')?.textContent?.trim())).toEqual([
      'Capacidad del tanque',
      'Precio por litro',
      'Consumo esperado',
      'Odómetro coherente',
      'Litros vs km',
      'Fraccionamiento',
      'Horario permitido',
      'Identidad del conductor',
      'Presencia en la estación',
      'Foto del odómetro',
      'Monto tope',
      'Ticket no duplicado',
      'Ticket coincide con el cargo',
      'Plazo de comprobación',
    ]);
    for (const item of items) {
      expect(item.querySelector('app-status-badge')?.textContent?.trim()).toBe('No evaluado');
      expect(item.querySelector('.result__check-reason')?.textContent).toMatch(
        /Control aún no disponible\.|Carga anterior a este control\.|La carga no tiene ticket\.|Pendiente de comprobar\./,
      );
    }
  });

  it('shows the authorized badge in the heading', () => {
    const { el } = setup();

    expect(el.querySelector('.result__authorization')?.textContent?.replace(/\s+/g, ' ')).toContain(
      'Autorización: Autorizada',
    );
  });

  it('shows an unauthorized load with its reason and the reconciliation not evaluated', () => {
    const { el } = setup({
      authorization: 'Unauthorized',
      evaluation: 'Alert',
      checks: [
        {
          control: 'AmountCap',
          id: 'check-1',
          reviewStatus: 'Open' as const,
          reviewReason: null,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewable: false,
          result: 'Alert',
          severity: 'Critical',
          reason: 'El importe supera el tope.',
          formula: null,
          values: [{ name: 'Tope', value: 800, unit: 'MXN', origin: 'Calculated' }],
        },
        {
          control: 'TankCapacity',
          id: 'check-1',
          reviewStatus: 'Open' as const,
          reviewReason: null,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewable: false,
          result: 'NotEvaluated',
          severity: null,
          reason: 'Carga no autorizada.',
          formula: null,
          values: [],
        },
      ],
    });

    const badge = el.querySelector('.result__authorization app-status-badge');
    expect(badge?.textContent?.trim()).toBe('No autorizada');
    expect(badge?.classList.contains('status-badge--info')).toBe(false);
    const amountCap = el.querySelector('[data-control="AmountCap"]');
    expect(amountCap?.querySelector('app-status-badge')?.textContent?.trim()).toBe(
      'Alerta · Crítica',
    );
    expect(amountCap?.textContent).toContain('El importe supera el tope.');
    expect(el.querySelector('[data-control="TankCapacity"]')?.textContent).toContain(
      'Carga no autorizada.',
    );
  });

  it('shows the passed state without a reason', () => {
    const { el } = setup({
      evaluation: 'Passed',
      checks: [
        {
          control: 'FuelPrice',
          id: 'check-1',
          reviewStatus: 'Open' as const,
          reviewReason: null,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewable: false,
          result: 'Passed',
          severity: null,
          reason: null,
          formula: null,
          values: [],
        },
      ],
    });

    expect(el.querySelector('.result__check app-status-badge')?.textContent?.trim()).toBe('Pasó');
    expect(el.querySelector('.result__check-reason')).toBeNull();
  });

  it('shows the severity in the alert badge, the values with their origin and the formula', () => {
    const { el } = setup({
      evaluation: 'Alert',
      checks: [
        {
          control: 'TankCapacity',
          id: 'check-1',
          reviewStatus: 'Open' as const,
          reviewReason: null,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewable: false,
          result: 'Alert',
          severity: 'Critical',
          reason: null,
          formula: 'litros > capacidad del tanque',
          values: [
            { name: 'Litros cargados', value: 80, unit: 'L', origin: 'Calculated' },
            { name: 'Capacidad del tanque', value: 60, unit: 'L', origin: 'Adjusted' },
          ],
        },
      ],
    });

    const item = el.querySelector('.result__check')!;
    expect(item.querySelector('app-status-badge')?.textContent?.trim()).toBe('Alerta · Crítica');
    const values = Array.from(item.querySelectorAll('.result__check-values li')).map((li) =>
      li.textContent?.replace(/[ \n]+/g, ' ').trim(),
    );
    expect(values).toEqual([
      'Litros cargados: 80.00 L\u00a0(Calculado)',
      'Capacidad del tanque: 60.00 L\u00a0(Ajuste del cliente)',
    ]);
    expect(item.querySelector('.result__check-formula')?.textContent).toContain(
      'litros > capacidad del tanque',
    );
  });

  const priceValues = (reference: 'Station' | 'Zone') => [
    { name: 'Precio del ticket', value: 22, unit: 'MXN/L', origin: 'Ticket' as const },
    { name: 'Precio de referencia', value: 20.125, unit: 'MXN/L', origin: reference },
    { name: 'Tolerancia de precio', value: 5, unit: '%', origin: 'ClientSettings' as const },
    { name: 'Límite', value: 21.131, unit: 'MXN/L', origin: 'Calculated' as const },
  ];

  it('shows the medium price alert with the station as reference and three decimals per liter', () => {
    const { el } = setup({
      evaluation: 'Alert',
      checks: [
        {
          control: 'FuelPrice',
          id: 'check-1',
          reviewStatus: 'Open' as const,
          reviewReason: null,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewable: false,
          result: 'Alert',
          severity: 'Medium',
          reason: null,
          formula: 'precio por litro > referencia × (1 + tolerancia)',
          values: priceValues('Station'),
        },
      ],
    });

    const item = el.querySelector('.result__check')!;
    expect(item.querySelector('app-status-badge')?.textContent?.trim()).toBe('Alerta · Media');
    const values = Array.from(item.querySelectorAll('.result__check-values li')).map((li) =>
      li.textContent?.replace(/[ \n]+/g, ' ').trim(),
    );
    expect(values).toEqual([
      'Precio del ticket: 22.000 MXN/L\u00a0(Ticket)',
      'Precio de referencia: 20.125 MXN/L\u00a0(Estación)',
      'Tolerancia de precio: 5.00 %\u00a0(Parámetro del cliente)',
      'Límite: 21.131 MXN/L\u00a0(Calculado)',
    ]);
    expect(item.querySelector('.result__check-formula')?.textContent).toContain(
      'precio por litro > referencia × (1 + tolerancia)',
    );
  });

  it('labels a zone reference in the price alert', () => {
    const { el } = setup({
      evaluation: 'Alert',
      checks: [
        {
          control: 'FuelPrice',
          id: 'check-1',
          reviewStatus: 'Open' as const,
          reviewReason: null,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewable: false,
          result: 'Alert',
          severity: 'Medium',
          reason: null,
          formula: 'precio por litro > referencia × (1 + tolerancia)',
          values: priceValues('Zone'),
        },
      ],
    });

    expect(el.querySelector('.result__check-values')?.textContent).toContain(
      'Precio de referencia: 20.125 MXN/L',
    );
    expect(el.querySelector('.result__check-values')?.textContent).toContain('(Zona)');
  });

  it('shows the missing reference reason when the price control is not evaluated', () => {
    const { el } = setup({
      checks: [
        {
          control: 'FuelPrice',
          id: 'check-1',
          reviewStatus: 'Open' as const,
          reviewReason: null,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewable: false,
          result: 'NotEvaluated',
          severity: null,
          reason: 'No hay precio de referencia para la estación ni para su zona.',
          formula: null,
          values: [],
        },
      ],
    });

    const item = el.querySelector('.result__check')!;
    expect(item.querySelector('app-status-badge')?.textContent?.trim()).toBe('No evaluado');
    expect(item.querySelector('.result__check-reason')?.textContent).toContain(
      'No hay precio de referencia para la estación ni para su zona.',
    );
    expect(item.querySelector('.result__check-values')).toBeNull();
  });

  it('labels the catalog origin as CONUEE and keeps a passed control without severity', () => {
    const { el } = setup({
      checks: [
        {
          control: 'TankCapacity',
          id: 'check-1',
          reviewStatus: 'Open' as const,
          reviewReason: null,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewable: false,
          result: 'Passed',
          severity: null,
          reason: null,
          formula: 'litros > capacidad del tanque',
          values: [{ name: 'Capacidad del tanque', value: 60, unit: 'L', origin: 'Catalog' }],
        },
      ],
    });

    const item = el.querySelector('.result__check')!;
    expect(item.querySelector('app-status-badge')?.textContent?.trim()).toBe('Pasó');
    expect(item.querySelector('.result__check-values')?.textContent).toContain('(CONUEE)');
  });

  const consumptionValues = (kmPerDayOrigin: 'Vehicle' | 'CompanyDefault') => [
    { name: 'Litros cargados del día', value: 20, unit: 'L', origin: 'Calculated' as const },
    { name: 'Días desde la carga anterior', value: 2, unit: 'días', origin: 'Calculated' as const },
    { name: 'Km por día', value: 120, unit: 'km/día', origin: kmPerDayOrigin },
    { name: 'Rendimiento', value: 15, unit: 'km/L', origin: 'Catalog' as const },
    { name: 'Litros esperados', value: 16, unit: 'L', origin: 'Calculated' as const },
    { name: 'Tolerancia de rendimiento', value: 20, unit: '%', origin: 'ClientSettings' as const },
    { name: 'Límite', value: 19.2, unit: 'L', origin: 'Calculated' as const },
  ];

  it('shows the medium consumption alert with its values, units and origins', () => {
    const { el } = setup({
      evaluation: 'Alert',
      checks: [
        {
          control: 'ExpectedConsumption',
          id: 'check-1',
          reviewStatus: 'Open' as const,
          reviewReason: null,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewable: false,
          result: 'Alert',
          severity: 'Medium',
          reason: null,
          formula: 'litros del día > litros esperados × (1 + tolerancia)',
          values: consumptionValues('CompanyDefault'),
        },
      ],
    });

    const item = el.querySelector('.result__check')!;
    expect(item.querySelector('app-status-badge')?.textContent?.trim()).toBe('Alerta · Media');
    const values = Array.from(item.querySelectorAll('.result__check-values li')).map((li) =>
      li.textContent?.replace(/[ \n]+/g, ' ').trim(),
    );
    expect(values).toEqual([
      'Litros cargados del día: 20.00 L\u00a0(Calculado)',
      'Días desde la carga anterior: 2 días\u00a0(Calculado)',
      'Km por día: 120.00 km/día\u00a0(Predeterminado de la empresa)',
      'Rendimiento: 15.00 km/L\u00a0(CONUEE)',
      'Litros esperados: 16.00 L\u00a0(Calculado)',
      'Tolerancia de rendimiento: 20.00 %\u00a0(Parámetro del cliente)',
      'Límite: 19.20 L\u00a0(Calculado)',
    ]);
    expect(item.querySelector('.result__check-formula')?.textContent).toContain(
      'litros del día > litros esperados × (1 + tolerancia)',
    );
  });

  it('labels a km per day set on the vehicle', () => {
    const { el } = setup({
      checks: [
        {
          control: 'ExpectedConsumption',
          id: 'check-1',
          reviewStatus: 'Open' as const,
          reviewReason: null,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewable: false,
          result: 'Passed',
          severity: null,
          reason: null,
          formula: 'litros del día > litros esperados × (1 + tolerancia)',
          values: consumptionValues('Vehicle'),
        },
      ],
    });

    expect(el.querySelector('.result__check-values')?.textContent).toContain('(Vehículo)');
  });

  it('shows the first-load reason when the consumption control cannot be evaluated', () => {
    const { el } = setup({
      checks: [
        {
          ...load.checks[2],
          reason: 'Es la primera carga del vehículo, no hay carga anterior.',
        },
      ],
    });

    const item = el.querySelector('.result__check')!;
    expect(item.querySelector('app-status-badge')?.textContent?.trim()).toBe('No evaluado');
    expect(item.textContent).toContain('Es la primera carga del vehículo, no hay carga anterior.');
  });

  it('shows a load with the three controls passed as passed', () => {
    const passed = (control: 'TankCapacity' | 'FuelPrice' | 'ExpectedConsumption') => ({
      control,
      id: 'check-1',
      reviewStatus: 'Open' as const,
      reviewReason: null,
      reviewNote: null,
      reviewedAt: null,
      reviewedBy: null,
      reviewable: false,
      result: 'Passed' as const,
      severity: null,
      reason: null,
      formula: 'f',
      values: [],
    });
    const { el } = setup({
      evaluation: 'Passed',
      checks: [passed('TankCapacity'), passed('FuelPrice'), passed('ExpectedConsumption')],
    });

    expect(el.querySelector('.result__summary')?.textContent).toContain('Pasó');
    const badges = Array.from(el.querySelectorAll('.result__check app-status-badge')).map((b) =>
      b.textContent?.trim(),
    );
    expect(badges).toEqual(['Pasó', 'Pasó', 'Pasó']);
  });

  it('shows the evaluation returned by the API, never as passed by default', () => {
    const { el } = setup();

    const summary = el.querySelector('.result__summary');
    expect(summary?.textContent).toContain('No evaluado');
    expect(summary?.textContent).not.toContain('Pasó');
  });

  it('labels a load without driver', () => {
    const { el } = setup({
      driverId: null,
      driverName: null,
      vehicleId: null,
      vehiclePlate: null,
      loadLink: 'WithoutDriver',
    });

    expect(el.querySelector('.result__summary')?.textContent).toContain('Sin conductor');
  });

  it('labels a load without vehicle', () => {
    const { el } = setup({ vehicleId: null, vehiclePlate: null, loadLink: 'WithoutVehicle' });

    expect(el.querySelector('.result__summary')?.textContent).toContain('Sin vehículo');
  });

  it('shows no label for a complete load', () => {
    const { el } = setup();

    expect(el.querySelector('.result__summary')?.textContent).not.toContain('Sin ');
  });

  it('emits again when asking for another load', () => {
    const { fixture, el } = setup();
    let emitted = false;
    fixture.componentInstance.again.subscribe(() => (emitted = true));

    el.querySelector<HTMLButtonElement>('button')?.click();

    expect(emitted).toBe(true);
  });

  it('shows the not evaluated reason of the legacy loads on the four new controls', () => {
    const { el } = setup();

    for (const control of ['OdometerConsistency', 'ActualYield', 'Splitting', 'Schedule']) {
      const item = el.querySelector(`[data-control="${control}"]`)!;
      expect(item.querySelector('app-status-badge')?.textContent?.trim()).toBe('No evaluado');
      expect(item.querySelector('.result__check-reason')?.textContent).toContain(
        'Carga anterior a este control.',
      );
    }
  });

  it('shows the values of the new controls with their origins', () => {
    const { el } = setup({
      evaluation: 'Alert',
      checks: [
        {
          control: 'OdometerConsistency',
          id: 'check-1',
          reviewStatus: 'Open' as const,
          reviewReason: null,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewable: false,
          result: 'Alert',
          severity: 'Critical',
          reason: null,
          formula: 'odómetro − odómetro anterior > 0',
          values: [
            { name: 'Odómetro', value: 45000, unit: 'km', origin: 'Capture' },
            { name: 'Odómetro anterior', value: 45230, unit: 'km', origin: 'PreviousLoad' },
          ],
        },
        {
          control: 'Splitting',
          id: 'check-1',
          reviewStatus: 'Open' as const,
          reviewReason: null,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewable: false,
          result: 'Alert',
          severity: 'Medium',
          reason: null,
          formula: 'horas desde otra carga < ventana',
          values: [
            { name: 'Horas desde la otra carga', value: 1.5, unit: 'h', origin: 'OtherLoad' },
            { name: 'Ventana', value: 2, unit: 'h', origin: 'ClientSettings' },
          ],
        },
      ],
    });

    const text = (control: string) =>
      el.querySelector(`[data-control="${control}"]`)?.textContent?.replace(/\s+/g, ' ');
    expect(text('OdometerConsistency')).toContain('Alerta · Crítica');
    expect(text('OdometerConsistency')).toContain('Odómetro: 45,000.00 km (Captura)');
    expect(text('OdometerConsistency')).toContain(
      'Odómetro anterior: 45,230.00 km (Carga anterior)',
    );
    expect(text('Splitting')).toContain('Alerta · Media');
    expect(text('Splitting')).toContain('Horas desde la otra carga: 1.50 h (Otra carga)');
  });

  it('shows a low alert with the neutral tone and the severity in the text', () => {
    const { el } = setup({
      evaluation: 'Alert',
      checks: [
        {
          control: 'Schedule',
          id: 'check-1',
          reviewStatus: 'Open' as const,
          reviewReason: null,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewable: false,
          result: 'Alert',
          severity: 'Low',
          reason: null,
          formula: 'hora dentro del horario restringido',
          values: [
            { name: 'Hora de la carga', value: 23, unit: 'h', origin: 'Capture' },
            { name: 'Inicio restringido', value: 22, unit: 'h', origin: 'ClientSettings' },
          ],
        },
        {
          control: 'ActualYield',
          id: 'check-1',
          reviewStatus: 'Open' as const,
          reviewReason: null,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewable: false,
          result: 'Alert',
          severity: 'Medium',
          reason: null,
          formula: null,
          values: [{ name: 'Rendimiento real', value: 6.5, unit: 'km/L', origin: 'Calculated' }],
        },
      ],
    });

    const low = el.querySelector('[data-control="Schedule"] app-status-badge')!;
    expect(low.textContent?.trim()).toBe('Alerta · Baja');
    expect(low.classList.contains('status-badge--info')).toBe(true);
    const medium = el.querySelector('[data-control="ActualYield"] app-status-badge')!;
    expect(medium.textContent?.trim()).toBe('Alerta · Media');
    expect(medium.classList.contains('status-badge--info')).toBe(false);
  });

  it('shows the three ticket controls with their pending reason', () => {
    const { el } = setup();

    expect(el.querySelector('[data-control="TicketDuplicate"]')?.textContent).toContain(
      'Ticket no duplicado',
    );
    expect(el.querySelector('[data-control="TicketAmount"]')?.textContent).toContain(
      'Ticket coincide con el cargo',
    );
    const deadline = el.querySelector('[data-control="TicketDeadline"]');
    expect(deadline?.textContent).toContain('Plazo de comprobación');
    expect(deadline?.querySelector('app-status-badge')?.textContent?.trim()).toBe('No evaluado');
    expect(deadline?.textContent).toContain('Pendiente de comprobar. Vence el 15/12/2026.');
  });

  it('shows the ticket alerts with their severity', () => {
    const { el } = setup({
      hasTicket: true,
      checks: [
        {
          control: 'TicketAmount',
          id: 'check-1',
          reviewStatus: 'Open' as const,
          reviewReason: null,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewable: false,
          result: 'Alert',
          severity: 'Medium',
          reason: 'El ticket difiere del cargo.',
          formula: null,
          values: [{ name: 'Diferencia', value: 12.5, unit: 'MXN', origin: 'Ticket' }],
        },
        {
          control: 'TicketDeadline',
          id: 'check-1',
          reviewStatus: 'Open' as const,
          reviewReason: null,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          reviewable: false,
          result: 'Alert',
          severity: 'Medium',
          reason: 'Plazo vencido el 15/12/2026.',
          formula: null,
          values: [],
        },
      ],
    });

    expect(
      el.querySelector('[data-control="TicketAmount"] app-status-badge')?.textContent?.trim(),
    ).toBe('Alerta · Media');
    expect(el.querySelector('[data-control="TicketAmount"]')?.textContent).toContain('12.50 MXN');
    expect(el.querySelector('[data-control="TicketDeadline"]')?.textContent).toContain(
      'Plazo vencido el 15/12/2026.',
    );
  });

  it('offers to attach a ticket only to a saved load without ticket', () => {
    const { fixture, el } = setup();
    const attach = vi.fn();
    fixture.componentInstance.attachTicket.subscribe(attach);

    const button = Array.from(el.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Adjuntar ticket',
    );
    button?.click();
    expect(attach).toHaveBeenCalledTimes(1);

    const withTicket = setup({ hasTicket: true, ticketUuid: 'x' });
    expect(withTicket.el.textContent).not.toContain('Adjuntar ticket');

    const preview = setup();
    preview.fixture.componentRef.setInput('preview', true);
    preview.fixture.detectChanges();
    expect(preview.el.textContent).not.toContain('Adjuntar ticket');
  });
});
