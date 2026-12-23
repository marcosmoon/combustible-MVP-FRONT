import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FuelLoad } from '../../fuel-loads/fuel-load.model';
import { RecentLoads } from './recent-loads';

describe('RecentLoads', () => {
  async function setup(loads: Partial<FuelLoad>[]) {
    TestBed.configureTestingModule({ imports: [RecentLoads], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(RecentLoads);
    fixture.componentRef.setInput('loads', loads);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('links each load to its detail with vehicle, date and amount', async () => {
    const el = await setup([
      {
        id: 'l1',
        vehiclePlate: 'ABC-123',
        loadDate: '2026-12-09',
        loadTime: '08:30:00',
        liters: 40,
        amount: 1000,
      },
    ]);

    expect(el.querySelector('a')?.getAttribute('href')).toBe('/fuel-loads/l1');
    expect(el.textContent).toContain('ABC-123');
    expect(el.textContent).toContain('09/12/2026 08:30');
    expect(el.textContent).toContain('$1,000.00');
  });

  it('says when there are no loads', async () => {
    const el = await setup([]);

    expect(el.textContent).toContain('Aún no hay cargas registradas.');
  });
});
