import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ReportPeriodsService } from '../../report-periods/report-periods.service';
import { periodsOf } from '../../report-periods/report-periods.testing';
import { SpendGroupBy, SpendReport, SpendReportItem } from '../spend-report.model';
import { SpendReportService } from '../spend-report.service';
import { SpendReportPage } from './spend-report-page';

function item(overrides: Partial<SpendReportItem> = {}): SpendReportItem {
  return {
    id: 'v1',
    name: 'ABC-123',
    amount: 1500,
    liters: 60,
    loadsCount: 3,
    averagePricePerLiter: 25,
    score: 14,
    criticalCount: 1,
    mediumCount: 1,
    lowCount: 0,
    ...overrides,
  };
}

function report(items: SpendReportItem[], groupBy: SpendGroupBy = 'vehicle'): SpendReport {
  return {
    from: '2026-11-18',
    to: '2026-12-17',
    groupBy,
    totals: { amount: 1500, liters: 60, loadsCount: 3 },
    items,
  };
}

describe('SpendReportPage', () => {
  function setup(get: (days: number, groupBy: SpendGroupBy) => Observable<SpendReport>) {
    const service = {
      get: vi.fn(get),
      export: vi.fn(() => of(new Blob(['x']))),
    };
    const periodsService = { list: vi.fn(() => of(periodsOf('Performance', 30, [30, 90]))) };
    TestBed.configureTestingModule({
      imports: [SpendReportPage],
      providers: [
        { provide: SpendReportService, useValue: service },
        { provide: ReportPeriodsService, useValue: periodsService },
      ],
    });
    const fixture = TestBed.createComponent(SpendReportPage);
    return { fixture, service, el: fixture.nativeElement as HTMLElement };
  }

  it('loads the default period grouped by vehicle and shows totals and rows', async () => {
    const { fixture, service, el } = setup(() => of(report([item()])));
    await fixture.whenStable();

    expect(service.get).toHaveBeenCalledWith(30, 'vehicle');
    expect(el.querySelector('.kpis')?.textContent).toContain('$1,500.00');
    const row = el.querySelector('tbody tr')!;
    expect(row.textContent).toContain('ABC-123');
    expect(row.textContent).toContain('14 · Alto');
  });

  it('shows the notice when the report fails', async () => {
    const { fixture, el } = setup(() => throwError(() => new HttpErrorResponse({ status: 500 })));
    await fixture.whenStable();

    expect(el.querySelector('[role="alert"]')).not.toBeNull();
    expect(el.querySelector('tbody')).toBeNull();
  });

  it('asks again when the grouping changes', async () => {
    const { fixture, service, el } = setup((_, groupBy) =>
      of(report([item({ name: groupBy === 'driver' ? 'Ana Pérez' : 'ABC-123' })], groupBy)),
    );
    await fixture.whenStable();

    const select = el.querySelector<HTMLSelectElement>('#spend-group')!;
    select.value = 'driver';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(service.get).toHaveBeenLastCalledWith(30, 'driver');
    expect(el.querySelector('thead')?.textContent).toContain('Conductor');
    expect(el.querySelector('tbody')?.textContent).toContain('Ana Pérez');
  });

  it('keeps the previous report visible while the new grouping loads, then replaces it', async () => {
    const next = new Subject<SpendReport>();
    const { fixture, el } = setup((_, groupBy) =>
      groupBy === 'driver' ? next : of(report([item({ name: 'ABC-123' })])),
    );
    await fixture.whenStable();

    const select = el.querySelector<HTMLSelectElement>('#spend-group')!;
    select.value = 'driver';
    select.dispatchEvent(new Event('change'));
    // The pending request keeps the fixture unstable, so flush effects manually.
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();

    expect(el.querySelector('tbody')?.textContent).toContain('ABC-123');
    expect(el.querySelector('.kpis')).not.toBeNull();
    expect(el.querySelector(':scope > .loading')).toBeNull();
    expect(el.querySelector('[aria-busy="true"]')).not.toBeNull();

    next.next(report([item({ name: 'Ana Pérez' })], 'driver'));
    next.complete();
    await fixture.whenStable();

    expect(el.querySelector('tbody')?.textContent).toContain('Ana Pérez');
    expect(el.querySelector('tbody')?.textContent).not.toContain('ABC-123');
    expect(el.querySelector('[aria-busy="true"]')).toBeNull();
  });

  it('does not keep the report of another company while the new company loads', async () => {
    const next = new Subject<SpendReport>();
    let calls = 0;
    const { fixture, el } = setup(() =>
      calls++ === 0 ? of(report([item({ name: 'ABC-123' })])) : next,
    );
    await fixture.whenStable();
    expect(el.querySelector('tbody')?.textContent).toContain('ABC-123');

    TestBed.inject(SelectedCompanyService).select('company-2', 'Otra empresa');
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();

    expect(el.textContent).not.toContain('ABC-123');
    expect(el.querySelector(':scope > .loading')).not.toBeNull();

    next.next(report([item({ name: 'ZZZ-999' })]));
    next.complete();
    await fixture.whenStable();
    expect(el.querySelector('tbody')?.textContent).toContain('ZZZ-999');
  });

  it('exports with the current period and grouping', async () => {
    const { fixture, service, el } = setup(() => of(report([item()])));
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    await fixture.whenStable();

    el.querySelector<HTMLButtonElement>('app-export-button button')!.click();

    expect(service.export).toHaveBeenCalledWith(30, 'vehicle');
  });
});
