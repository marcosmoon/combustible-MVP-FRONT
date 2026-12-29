import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { AlertsService } from '../../alerts/alerts.service';
import { FuelLoad, LoadCheck } from '../fuel-load.model';
import { makeAlert, makeCheck, makeLoad, polyfillDialog } from '../fuel-load.testing';
import { VehiclesService } from '../../vehicles/vehicles.service';
import { FuelLoadsService } from '../fuel-loads.service';
import { FuelLoadDetail } from './fuel-load-detail';

const capValues = [
  { name: 'Distancia esperada', value: 560, unit: 'km', origin: 'Calculated' as const },
  { name: 'Monto tope', value: 1427.45, unit: 'MXN', origin: 'Calculated' as const },
];

const checks: LoadCheck[] = [
  makeCheck({
    id: 'k-cap',
    control: 'AmountCap',
    result: 'Alert',
    severity: 'Critical',
    reason: 'El importe supera el tope.',
    formula: 'importe ≤ tope',
    values: capValues,
  }),
  makeCheck({
    id: 'k-tank',
    control: 'TankCapacity',
    result: 'Passed',
    formula: 'litros ≤ tanque',
  }),
  makeCheck({
    id: 'k-price',
    control: 'FuelPrice',
    result: 'Alert',
    severity: 'Medium',
    reviewStatus: 'Reviewed',
    reviewReason: 'Justified',
    reviewNote: 'Precio de caseta',
    reviewedBy: 'ana',
    reviewable: true,
    reviewedAt: '2026-12-10T15:00:00Z',
  }),
  makeCheck({
    id: 'k-ticket',
    control: 'TicketDeadline',
    result: 'NotEvaluated',
    reason: 'Sin ticket.',
  }),
];

describe('FuelLoadDetail', () => {
  beforeAll(polyfillDialog);
  afterEach(() => document.body.replaceChildren());

  function setup(get: (id: string) => Observable<FuelLoad>) {
    const service = {
      get: vi.fn(get),
      attachTicket: vi.fn(() => of(makeLoad({ hasTicket: true }))),
      correctVehicle: vi.fn(() => of(makeLoad({ vehicleCorrected: true }))),
      release: vi.fn(() => of(makeLoad())),
    };
    const alerts = {
      review: vi.fn(() => of(makeAlert({ status: 'Reviewed' }))),
      reopen: vi.fn(() => of(makeAlert())),
    };
    TestBed.configureTestingModule({
      imports: [FuelLoadDetail],
      providers: [
        provideRouter([]),
        { provide: FuelLoadsService, useValue: service },
        { provide: AlertsService, useValue: alerts },
        {
          provide: VehiclesService,
          useValue: {
            list: () => of({ items: [{ id: 'v2', plate: 'XYZ-999', active: true }], total: 1 }),
          },
        },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: 'l1' })) } },
      ],
    });
    const fixture = TestBed.createComponent(FuelLoadDetail);
    document.body.appendChild(fixture.nativeElement);
    return { fixture, service, alerts, el: fixture.nativeElement as HTMLElement };
  }

  const detail = () => of(makeLoad({ checks }));

  it('loads the load of the route and shows the summary', async () => {
    const { fixture, service, el } = setup(detail);
    await fixture.whenStable();

    expect(service.get).toHaveBeenCalledWith('l1');
    const text = el.querySelector('.summary')!.textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('09/12/2026 14:30');
    expect(text).toContain('ABC-123');
    expect(text).toContain('Ana Pérez');
    expect(text).toContain('Estación Centro');
    expect(text).toContain('60.00 L');
    expect(text).toContain('$1,500.00');
    expect(text).toContain('$1,427.45');
    expect(text).toContain('Autorizada');
    expect(text).toContain('Pendiente');
  });

  it('groups the checks by stage with result badges', async () => {
    const { fixture, el } = setup(detail);
    await fixture.whenStable();

    const titles = Array.from(el.querySelectorAll('h2.detail__title')).map((h) =>
      h.textContent?.trim(),
    );
    expect(titles).toEqual(['Resumen', 'Autorización', 'Reconciliación', 'Ticket y CFDI']);
    const cap = el.querySelector('[data-control="AmountCap"]')!;
    expect(cap.querySelector('app-status-badge')?.textContent?.trim()).toBe('! Alerta · Crítica');
    expect(cap.textContent).toContain('Fórmula: importe ≤ tope');
    expect(cap.querySelector('tbody tr')?.textContent).toContain('Distancia esperada');
    expect(cap.querySelector('tbody tr')?.textContent).toContain('Calculado');
    expect(
      el.querySelector('[data-control="TankCapacity"] app-status-badge')?.textContent?.trim(),
    ).toBe('✓ Pasó');
    expect(
      el.querySelector('[data-control="TicketDeadline"] app-status-badge')?.textContent?.trim(),
    ).toBe('– No evaluado');
  });

  it('shows the amount cap calculation panel', async () => {
    const { fixture, el } = setup(detail);
    await fixture.whenStable();

    expect(
      el.querySelector('app-amount-cap-panel .cap__conclusion')?.textContent?.replace(/\s+/g, ' '),
    ).toContain('Monto de la carga $1,500.00 > tope $1,427.45');
  });

  it('shows the review state of each alert with the right action', async () => {
    const { fixture, el } = setup(detail);
    await fixture.whenStable();

    const open = el.querySelector('[data-control="AmountCap"] .checks__review')!;
    expect(open.textContent).toContain('pendiente de revisión');
    expect(open.querySelector('button')?.textContent?.trim()).toBe('Revisar');
    const reviewed = el.querySelector('[data-control="FuelPrice"] .checks__review')!;
    expect(reviewed.textContent?.replace(/\s+/g, ' ')).toContain(
      'Revisada: Justificada. Precio de caseta',
    );
    expect(reviewed.textContent).toContain('ana');
    expect(reviewed.querySelector('button')?.textContent?.trim()).toBe('Reabrir');
    expect(el.querySelector('[data-control="TankCapacity"] .checks__review')).toBeNull();
  });

  it('reviews an alert with a reason and reloads the load', async () => {
    const { fixture, service, alerts, el } = setup(detail);
    await fixture.whenStable();
    (
      el.querySelector('[data-control="AmountCap"] .checks__review button') as HTMLButtonElement
    ).click();
    await fixture.whenStable();
    const reason = el.querySelector<HTMLSelectElement>('#rv-reason')!;
    reason.value = 'ConfirmedDeviation';
    reason.dispatchEvent(new Event('input'));
    const note = el.querySelector<HTMLTextAreaElement>('#rv-note')!;
    note.value = 'Confirmada con el conductor';
    note.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    el.querySelector('app-review-dialog form')!.dispatchEvent(
      new Event('submit', { cancelable: true }),
    );
    await fixture.whenStable();
    await fixture.whenStable();

    expect(alerts.review).toHaveBeenCalledWith('k-cap', {
      reason: 'ConfirmedDeviation',
      note: 'Confirmada con el conductor',
    });
    expect(service.get).toHaveBeenCalledTimes(2);
  });

  it('reopens a reviewed alert after confirming and reloads the load', async () => {
    const { fixture, service, alerts, el } = setup(detail);
    await fixture.whenStable();
    (
      el.querySelector('[data-control="FuelPrice"] .checks__review button') as HTMLButtonElement
    ).click();
    await fixture.whenStable();
    (el.querySelector('app-confirm-dialog .btn--danger') as HTMLButtonElement).click();
    await fixture.whenStable();
    await fixture.whenStable();

    expect(alerts.reopen).toHaveBeenCalledWith('k-price');
    expect(service.get).toHaveBeenCalledTimes(2);
  });

  it('offers to attach the ticket only when it is missing', async () => {
    const withTicket = setup(() => of(makeLoad({ hasTicket: true, ticketUuid: 'abc', checks })));
    await withTicket.fixture.whenStable();
    expect(withTicket.el.querySelector('.summary')?.textContent).not.toContain('Adjuntar ticket');
    expect(withTicket.el.querySelector('.summary')?.textContent).toContain('Comprobado');
  });

  it('moves the load to another vehicle and reloads it', async () => {
    const { fixture, service, el } = setup(detail);
    await fixture.whenStable();
    (el.querySelector('app-correct-vehicle button') as HTMLButtonElement).click();
    await fixture.whenStable();
    const select = el.querySelector<HTMLSelectElement>('#cv-vehicle')!;
    select.value = 'v2';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    el.querySelector('app-correct-vehicle form')!.dispatchEvent(
      new Event('submit', { cancelable: true }),
    );
    await fixture.whenStable();
    await fixture.whenStable();

    expect(service.correctVehicle).toHaveBeenCalledWith('l1', 'v2');
    expect(service.get).toHaveBeenCalledTimes(2);
  });

  it('attaches the ticket and reloads the load', async () => {
    const { fixture, service, el } = setup(detail);
    await fixture.whenStable();
    [...el.querySelectorAll<HTMLButtonElement>('.summary button')]
      .find((b) => b.textContent?.includes('Adjuntar'))!
      .click();
    await fixture.whenStable();
    const uuid = el.querySelector<HTMLInputElement>('#tk-uuid')!;
    uuid.value = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
    uuid.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    el.querySelector('app-ticket-dialog form')!.dispatchEvent(
      new Event('submit', { cancelable: true }),
    );
    await fixture.whenStable();
    await fixture.whenStable();

    expect(service.get).toHaveBeenCalledTimes(2);
  });

  it('releases an unauthorized load with a reason and reloads it', async () => {
    const { fixture, service, el } = setup(() =>
      of(makeLoad({ authorization: 'Unauthorized', checks: [checks[0]] })),
    );
    await fixture.whenStable();
    (el.querySelector('app-release-load button') as HTMLButtonElement).click();
    await fixture.whenStable();
    const submitRelease = async () => {
      el.querySelector('app-release-load form')!.dispatchEvent(
        new Event('submit', { cancelable: true }),
      );
      await fixture.whenStable();
      await fixture.whenStable();
    };

    await submitRelease();
    expect(service.release).not.toHaveBeenCalled();

    const reason = el.querySelector<HTMLTextAreaElement>('#rl-reason')!;
    reason.value = ' Urgencia en carretera ';
    reason.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    await submitRelease();

    expect(service.release).toHaveBeenCalledWith('l1', 'Urgencia en carretera');
    expect(service.get).toHaveBeenCalledTimes(2);
  });

  it('shows who released a load and why, without offering to release it again', async () => {
    const { fixture, el } = setup(() =>
      of(
        makeLoad({
          releasedAt: '2026-12-10T15:00:00Z',
          releasedBy: 'ana',
          releaseReason: 'Urgencia',
        }),
      ),
    );
    await fixture.whenStable();

    const summary = el.querySelector('.summary')!.textContent!.replace(/\s+/g, ' ');
    expect(summary).toContain('Liberada por ana el 10/12/2026: Urgencia');
    expect(el.querySelector('app-release-load')).toBeNull();
  });

  it('offers a single review for the alert of an unauthorized load', async () => {
    const { fixture, el } = setup(() =>
      of(
        makeLoad({
          authorization: 'Unauthorized',
          checks: [
            checks[0],
            makeCheck({ id: 'k-gps', control: 'Gps', result: 'Alert', reviewable: false }),
          ],
        }),
      ),
    );
    await fixture.whenStable();

    expect(el.querySelectorAll('.checks__review button').length).toBe(1);
    expect(el.querySelector('[data-control="Gps"]')!.textContent).toContain('«Monto tope»');
  });

  it('says there was no reconciliation for an unauthorized load', async () => {
    const { fixture, el } = setup(() =>
      of(makeLoad({ authorization: 'Unauthorized', checks: [checks[0]] })),
    );
    await fixture.whenStable();

    expect(el.textContent).toContain('No hubo reconciliación');
    expect(el.querySelector('.summary')?.textContent).toContain('No autorizada');
  });

  it('shows the 404 state', async () => {
    const { fixture, el } = setup(() => throwError(() => new HttpErrorResponse({ status: 404 })));
    await fixture.whenStable();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain('No encontramos esta carga');
    expect(el.querySelector('.summary')).toBeNull();
  });

  it('shows the generic error notice on other failures', async () => {
    const { fixture, el } = setup(() => throwError(() => new HttpErrorResponse({ status: 500 })));
    await fixture.whenStable();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain('No se pudo cargar');
  });

  it('shows the loading state', () => {
    const { fixture, el } = setup(() => new Observable<FuelLoad>());
    fixture.detectChanges();

    expect(el.querySelector('[role="status"]')?.textContent).toContain('Cargando');
  });
});
