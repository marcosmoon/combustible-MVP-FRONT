import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { AlertsService } from '../../alerts/alerts.service';
import { FuelLoadsService } from '../../fuel-loads/fuel-loads.service';
import { ReportPeriod } from '../../report-periods/report-period.model';
import { ReportPeriodsService } from '../../report-periods/report-periods.service';
import { periodsOf } from '../../report-periods/report-periods.testing';
import { AlertItem } from '../../alerts/alert.model';
import { Dashboard } from '../dashboard.model';
import { DashboardService } from '../dashboard.service';
import { DashboardPage } from './dashboard-page';

const dashboard: Dashboard = {
  from: '2026-11-18',
  to: '2026-12-17',
  loadsCount: 12,
  totalAmount: 18250.5,
  totalLiters: 710.25,
  averagePricePerLiter: 25.69,
  unauthorizedCount: 2,
  openAlertsCount: 7,
  openCriticalAlertsCount: 3,
  pendingTicketCount: 4,
  estimatedLossExcessLiters: 250,
  estimatedLossOverprice: 60,
  estimatedLossTotal: 310,
  reviewedAlertsCount: 4,
  confirmedAlertsCount: 3,
  daily: [{ date: '2026-12-09', amount: 1000, liters: 40, hasOpenCriticalAlert: true }],
  vehicleRisk: [
    {
      vehicleId: 'v1',
      plate: 'ABC-123',
      driverName: 'Ana',
      score: 14,
      criticalCount: 1,
      mediumCount: 1,
      lowCount: 0,
      loadsCount: 5,
    },
  ],
};

const alert: AlertItem = {
  checkId: 'c1',
  loadId: 'l1',
  loadDate: '2026-12-09',
  loadTime: '08:30:00',
  vehicleId: 'v1',
  vehiclePlate: 'ABC-123',
  driverId: 'd1',
  driverName: 'Ana',
  control: 'FuelPrice',
  severity: 'Medium',
  informative: false,
  formula: null,
  values: [],
  status: 'Open',
  reviewReason: null,
  reviewNote: null,
  reviewedAt: null,
  reviewedBy: null,
  unauthorized: false,
  reasons: [],
  description: 'El precio pagado está arriba de la referencia.',
};

describe('DashboardPage', () => {
  function setup(
    get: (days: number) => Observable<Dashboard>,
    periods: () => Observable<ReportPeriod[]> = () => of(periodsOf('Dashboard', 30, [7, 30, 90])),
  ) {
    const service = { get: vi.fn(get), exportLoss: vi.fn(() => of(new Blob())) };
    const periodsService = { list: vi.fn(periods) };
    const alertsService = {
      list: vi.fn(() => of({ items: [alert], total: 1, page: 1, pageSize: 5 })),
      review: vi.fn(() => of(alert)),
    };
    TestBed.configureTestingModule({
      imports: [DashboardPage],
      providers: [
        provideRouter([]),
        { provide: DashboardService, useValue: service },
        { provide: AlertsService, useValue: alertsService },
        { provide: ReportPeriodsService, useValue: periodsService },
        {
          provide: FuelLoadsService,
          useValue: { list: () => of({ items: [], total: 0, page: 1, pageSize: 5 }) },
        },
      ],
    });
    const fixture = TestBed.createComponent(DashboardPage);
    return {
      fixture,
      service,
      periodsService,
      alertsService,
      el: fixture.nativeElement as HTMLElement,
    };
  }

  function tile(el: HTMLElement, name: string): string {
    const term = Array.from(el.querySelectorAll('.kpi dt')).find(
      (t) => t.textContent?.trim() === name,
    );
    return term?.nextElementSibling?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  }

  it('asks for the default period of the API and shows the nine tiles', async () => {
    const { fixture, service, periodsService, el } = setup(() => of(dashboard));
    await fixture.whenStable();

    expect(periodsService.list).toHaveBeenCalledWith('Dashboard');
    expect(service.get).toHaveBeenCalledWith(30);
    expect(tile(el, 'Gasto')).toBe('$18,250.50');
    expect(tile(el, 'Litros')).toBe('710.25 L');
    expect(tile(el, 'Precio promedio')).toBe('$25.69 /L');
    expect(tile(el, 'Cargas')).toBe('12');
    expect(tile(el, 'No autorizadas')).toBe('2');
    expect(tile(el, 'Alertas abiertas')).toBe('7 3 críticas');
    expect(tile(el, 'Tickets pendientes')).toBe('4');
    expect(tile(el, 'Pérdida estimada')).toBe(
      '$310.00 Por litros excedentes $250.00 · Por sobreprecio $60.00',
    );
    expect(tile(el, 'Alertas confirmadas')).toBe('3 de 4 revisadas fueron desvío real');
  });

  it('highlights the critical alerts only when there are some', async () => {
    const { fixture, el } = setup(() => of({ ...dashboard, openCriticalAlertsCount: 0 }));
    await fixture.whenStable();

    expect(el.querySelector('.kpi--critical')).toBeNull();
    expect(tile(el, 'Alertas abiertas')).toContain('0 críticas');
  });

  it('shows "Sin datos" for a missing average price', async () => {
    const { fixture, el } = setup(() => of({ ...dashboard, averagePricePerLiter: null }));
    await fixture.whenStable();

    expect(tile(el, 'Precio promedio')).toBe('Sin datos');
  });

  it('shows the chart, the risk list and the link to the alerts', async () => {
    const { fixture, el } = setup(() => of(dashboard));
    await fixture.whenStable();

    expect(el.querySelector('app-daily-spend-chart .chart__bar')).not.toBeNull();
    expect(el.querySelector('app-vehicle-risk-list')?.textContent).toContain('ABC-123');
    expect(el.querySelector('a[href="/alerts"]')?.textContent).toContain('Ver alertas');
  });

  it('lists the alerts to review, whatever the period', async () => {
    const { fixture, alertsService, el } = setup(() => of(dashboard));
    await fixture.whenStable();

    expect(alertsService.list).toHaveBeenCalledWith({ page: 1, pageSize: 5 });
    const list = el.querySelector('app-pending-alerts')!;
    expect(list.textContent).toContain('ABC-123');
    expect(list.textContent).toContain('El precio pagado está arriba de la referencia.');
    expect(list.querySelector('a')?.getAttribute('href')).toBe('/fuel-loads/l1');
  });

  it('reloads the panel after a review', async () => {
    const { fixture, service, alertsService } = setup(() => of(dashboard));
    await fixture.whenStable();
    (fixture.componentInstance as unknown as { onAlertUpdated(): void }).onAlertUpdated();
    await fixture.whenStable();

    expect(alertsService.list).toHaveBeenCalledTimes(2);
    expect(service.get).toHaveBeenCalledTimes(2);
  });

  it('exports the loss of the chosen period', async () => {
    const { fixture, service, el } = setup(() => of(dashboard));
    await fixture.whenStable();
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    const button = Array.from(el.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Exportar pérdida',
    );
    button?.click();

    expect(service.exportLoss).toHaveBeenCalledWith(30);
    vi.restoreAllMocks();
  });

  it('reloads with the chosen period', async () => {
    const { fixture, service, el } = setup(() => of(dashboard));
    await fixture.whenStable();
    const select = el.querySelector<HTMLSelectElement>('#period-days')!;
    select.value = '90';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(service.get).toHaveBeenLastCalledWith(90);
    expect(Array.from(select.options).map((o) => o.value)).toEqual(['7', '30', '90']);
    expect(Array.from(select.options).map((o) => o.textContent?.trim())).toEqual([
      '7 días',
      '30 días',
      '90 días',
    ]);
  });

  it('preselects a different configured default', async () => {
    const { fixture, service, el } = setup(
      () => of(dashboard),
      () => of(periodsOf('Dashboard', 7, [7, 14])),
    );
    await fixture.whenStable();

    expect(service.get).toHaveBeenCalledWith(7);
    expect(el.querySelector<HTMLSelectElement>('#period-days')!.value).toBe('7');
  });

  it('disables the select and shows the notice when the periods fail', async () => {
    const { fixture, service, el } = setup(
      () => of(dashboard),
      () => throwError(() => new HttpErrorResponse({ status: 500 })),
    );
    await fixture.whenStable();

    expect(el.querySelector<HTMLSelectElement>('#period-days')!.disabled).toBe(true);
    expect(el.querySelector('[role="alert"]')).not.toBeNull();
    expect(service.get).not.toHaveBeenCalled();
  });

  it('ignores a period that is not offered', async () => {
    const { fixture, service, el } = setup(() => of(dashboard));
    await fixture.whenStable();
    const select = el.querySelector<HTMLSelectElement>('#period-days')!;
    select.dispatchEvent(new Event('change'));
    (fixture.componentInstance as unknown as { onDaysChange(v: string): void }).onDaysChange('15');
    await fixture.whenStable();

    expect(service.get).toHaveBeenCalledTimes(1);
  });

  it('opens the alerts of a vehicle', async () => {
    const { fixture, el } = setup(() => of(dashboard));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    await fixture.whenStable();
    (el.querySelector('app-vehicle-risk-list tbody button') as HTMLButtonElement).click();

    expect(navigate).toHaveBeenCalledWith(['/alerts'], { queryParams: { vehicleId: 'v1' } });
  });

  it('shows the loading state', () => {
    const { fixture, el } = setup(() => new Observable<Dashboard>());
    fixture.detectChanges();

    expect(el.querySelector('[role="status"]')?.textContent).toContain('Cargando');
  });

  it('shows the error notice', async () => {
    const { fixture, el } = setup(() => throwError(() => new HttpErrorResponse({ status: 500 })));
    await fixture.whenStable();

    expect(el.querySelector('[role="alert"]')).not.toBeNull();
    expect(el.querySelector('.kpi')).toBeNull();
  });
});
