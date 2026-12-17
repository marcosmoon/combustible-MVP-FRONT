import { TestBed } from '@angular/core/testing';
import { DailySpend } from '../dashboard.model';
import { DailySpendChart } from './daily-spend-chart';

const days: DailySpend[] = [
  { date: '2026-12-08', amount: 500, liters: 20, hasOpenCriticalAlert: false },
  { date: '2026-12-09', amount: 1000, liters: 40, hasOpenCriticalAlert: true },
  { date: '2026-12-10', amount: 0, liters: 0, hasOpenCriticalAlert: false },
];

describe('DailySpendChart', () => {
  async function setup(value: DailySpend[]) {
    const fixture = TestBed.createComponent(DailySpendChart);
    fixture.componentRef.setInput('days', value);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('scales each bar against the highest day', async () => {
    const el = await setup(days);

    const heights = Array.from(el.querySelectorAll<HTMLElement>('.chart__bar')).map(
      (bar) => bar.style.height,
    );
    expect(heights).toEqual(['50%', '100%', '0%']);
  });

  it('marks only the days with an open critical alert', async () => {
    const el = await setup(days);

    const markers = Array.from(el.querySelectorAll('.chart__marker')).map((m) =>
      m.textContent?.trim(),
    );
    expect(markers).toEqual(['', '●', '']);
  });

  it('describes the chart for screen readers', async () => {
    const el = await setup(days);

    expect(el.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe(
      'Gráfica de barras del gasto diario de 3 días. 1 día tiene una alerta crítica abierta.',
    );
  });

  it('offers the same data as a table', async () => {
    const el = await setup(days);

    const rows = el.querySelectorAll('details tbody tr');
    expect(rows).toHaveLength(3);
    expect(rows[1].textContent).toContain('09/12/2026');
    expect(rows[1].textContent).toContain('$1,000.00');
    expect(rows[1].textContent).toContain('40.00 L');
    expect(rows[1].textContent).toContain('Sí');
    expect(el.querySelector('details caption')).not.toBeNull();
  });

  it('shows an empty state without days', async () => {
    const el = await setup([]);

    expect(el.textContent).toContain('No hay gasto en el periodo.');
    expect(el.querySelector('.chart__bar')).toBeNull();
  });
});
