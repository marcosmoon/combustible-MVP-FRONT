import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { ReportPeriod } from '../../report-periods/report-period.model';
import { ReportPeriodsService } from '../../report-periods/report-periods.service';
import { periodsOf } from '../../report-periods/report-periods.testing';
import { VehiclePerformance, VehiclePerformanceItem } from '../vehicle.model';
import { VehiclesService } from '../vehicles.service';
import { VehiclePerformancePage } from './vehicle-performance';

function item(overrides: Partial<VehiclePerformanceItem> = {}): VehiclePerformanceItem {
  return {
    vehicleId: 'v1',
    plate: 'ABC-123',
    active: true,
    expectedKmPerLiter: 11.5,
    expectedSource: 'Catalog',
    actualKmPerLiter: 9.2,
    kmTravelled: 1380,
    litersUsed: 150,
    loadsCount: 4,
    deviationPercent: -20,
    score: 14,
    ...overrides,
  };
}

function report(items: VehiclePerformanceItem[]): VehiclePerformance {
  return { from: '2026-09-18', to: '2026-12-17', toleranceMarkPercent: 10, items };
}

describe('VehiclePerformancePage', () => {
  function setup(
    performance: (days: number) => Observable<VehiclePerformance>,
    periods: () => Observable<ReportPeriod[]> = () =>
      of(periodsOf('Performance', 90, [30, 90, 180])),
  ) {
    const service = { performance: vi.fn(performance) };
    const periodsService = { list: vi.fn(periods) };
    TestBed.configureTestingModule({
      imports: [VehiclePerformancePage],
      providers: [
        { provide: VehiclesService, useValue: service },
        { provide: ReportPeriodsService, useValue: periodsService },
      ],
    });
    const fixture = TestBed.createComponent(VehiclePerformancePage);
    return { fixture, service, periodsService, el: fixture.nativeElement as HTMLElement };
  }

  it('offers the periods of the API and preselects the default one', async () => {
    const { fixture, service, el } = setup(() => of(report([item()])));
    await fixture.whenStable();

    expect(service.performance).toHaveBeenCalledWith(90);
    const select = el.querySelector<HTMLSelectElement>('#performance-days')!;
    expect(Array.from(select.options).map((o) => o.value)).toEqual(['30', '90', '180']);
    expect(Array.from(select.options).map((o) => o.textContent?.trim())).toEqual([
      '30 días',
      '90 días',
      '180 días',
    ]);
    expect(select.value).toBe('90');
  });

  it('uses the configured default whatever it is', async () => {
    const { fixture, service, periodsService } = setup(
      () => of(report([item()])),
      () => of(periodsOf('Performance', 15, [15, 45])),
    );
    await fixture.whenStable();

    expect(periodsService.list).toHaveBeenCalledWith('Performance');
    expect(service.performance).toHaveBeenCalledWith(15);
  });

  it('disables the select and shows the notice when the periods fail', async () => {
    const { fixture, service, el } = setup(
      () => of(report([item()])),
      () => throwError(() => new HttpErrorResponse({ status: 500 })),
    );
    await fixture.whenStable();

    expect(el.querySelector<HTMLSelectElement>('#performance-days')!.disabled).toBe(true);
    expect(el.querySelector('[role="alert"]')).not.toBeNull();
    expect(service.performance).not.toHaveBeenCalled();
  });

  it('renders expected with its origin, real, km, liters, deviation and score', async () => {
    const { fixture, el } = setup(() => of(report([item()])));
    await fixture.whenStable();

    const row = el.querySelector('tbody tr')!;
    expect(row.querySelector('th')?.textContent).toContain('ABC-123');
    const text = row.textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('11.50 (Catálogo)');
    expect(text).toContain('9.20');
    expect(text).toContain('1,380');
    expect(text).toContain('150.00 L');
    expect(text).toContain('-20.0 %');
    expect(row.querySelector('app-deviation-bar .deviation__mark')).not.toBeNull();
    expect(row.querySelector('app-status-badge:last-of-type')?.textContent?.trim()).toBe(
      '14 · Alto',
    );
    expect(el.textContent).toContain('tolerancia de la empresa (10 %)');
  });

  it('shows "Sin datos" for a vehicle without real yield', async () => {
    const { fixture, el } = setup(() =>
      of(
        report([
          item({ actualKmPerLiter: null, deviationPercent: null, expectedSource: 'Adjusted' }),
        ]),
      ),
    );
    await fixture.whenStable();

    const cells = Array.from(el.querySelectorAll('tbody td')).map((c) => c.textContent?.trim());
    expect(cells[0]).toContain('(Ajustado)');
    expect(cells[1]).toBe('Sin datos');
    expect(cells[4]).toBe('Sin datos');
  });

  it('marks the inactive vehicles', async () => {
    const { fixture, el } = setup(() => of(report([item({ active: false })])));
    await fixture.whenStable();

    expect(el.querySelector('tbody th app-status-badge')?.textContent?.trim()).toBe('Baja');
  });

  it('reloads with the chosen period', async () => {
    const { fixture, service, el } = setup(() => of(report([item()])));
    await fixture.whenStable();
    const select = el.querySelector<HTMLSelectElement>('#performance-days')!;
    select.value = '180';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(service.performance).toHaveBeenLastCalledWith(180);
  });

  it('shows the empty state', async () => {
    const { fixture, el } = setup(() => of(report([])));
    await fixture.whenStable();

    expect(el.textContent).toContain('No hay vehículos registrados.');
  });

  it('shows the loading state', () => {
    const { fixture, el } = setup(() => new Observable<VehiclePerformance>());
    fixture.detectChanges();

    expect(el.querySelector('[role="status"]')?.textContent).toContain('Cargando');
  });

  it('shows the error notice', async () => {
    const { fixture, el } = setup(() => throwError(() => new HttpErrorResponse({ status: 500 })));
    await fixture.whenStable();

    expect(el.querySelector('[role="alert"]')).not.toBeNull();
  });
});
