import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ReportPeriodsService } from '../report-periods.service';
import { periodsOf } from '../report-periods.testing';
import { ReportPeriodsPage } from './report-periods-page';

describe('ReportPeriodsPage', () => {
  it('shows an editable list for Panel and for Rendimiento', async () => {
    const list = vi.fn((scope: 'Dashboard' | 'Performance') => of(periodsOf(scope, 30, [30, 90])));
    TestBed.configureTestingModule({
      providers: [{ provide: ReportPeriodsService, useValue: { list } }],
    });
    const fixture = TestBed.createComponent(ReportPeriodsPage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(list).toHaveBeenCalledWith('Dashboard');
    expect(list).toHaveBeenCalledWith('Performance');
    expect(el.textContent).toContain('Panel');
    expect(el.textContent).toContain('Rendimiento');
    expect(el.querySelectorAll('button.btn').length).toBeGreaterThanOrEqual(2);
    expect(el.textContent).toContain('Agregar periodo');
  });
});
