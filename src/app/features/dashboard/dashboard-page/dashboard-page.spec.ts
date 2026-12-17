import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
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

describe('DashboardPage', () => {
  function setup(get: (days: number) => Observable<Dashboard>) {
    const service = { get: vi.fn(get) };
    TestBed.configureTestingModule({
      imports: [DashboardPage],
      providers: [provideRouter([]), { provide: DashboardService, useValue: service }],
    });
    const fixture = TestBed.createComponent(DashboardPage);
    return { fixture, service, el: fixture.nativeElement as HTMLElement };
  }

  function tile(el: HTMLElement, name: string): string {
    const term = Array.from(el.querySelectorAll('.kpi dt')).find(
      (t) => t.textContent?.trim() === name,
    );
    return term?.nextElementSibling?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  }

  it('asks for 30 days by default and shows the seven tiles', async () => {
    const { fixture, service, el } = setup(() => of(dashboard));
    await fixture.whenStable();

    expect(service.get).toHaveBeenCalledWith(30);
    expect(tile(el, 'Gasto')).toBe('$18,250.50');
    expect(tile(el, 'Litros')).toBe('710.25 L');
    expect(tile(el, 'Precio promedio')).toBe('$25.69 /L');
    expect(tile(el, 'Cargas')).toBe('12');
    expect(tile(el, 'No autorizadas')).toBe('2');
    expect(tile(el, 'Alertas abiertas')).toBe('7 3 críticas');
    expect(tile(el, 'Tickets pendientes')).toBe('4');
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

  it('reloads with the chosen period', async () => {
    const { fixture, service, el } = setup(() => of(dashboard));
    await fixture.whenStable();
    const select = el.querySelector<HTMLSelectElement>('#period-days')!;
    select.value = '90';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(service.get).toHaveBeenLastCalledWith(90);
    expect(Array.from(select.options).map((o) => o.value)).toEqual(['7', '30', '90']);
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
