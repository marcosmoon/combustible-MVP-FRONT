import { TestBed } from '@angular/core/testing';
import { VehicleRisk } from '../dashboard.model';
import { VehicleRiskList } from './vehicle-risk-list';

const items: VehicleRisk[] = [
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
  {
    vehicleId: 'v2',
    plate: 'XYZ-789',
    driverName: null,
    score: 4,
    criticalCount: 0,
    mediumCount: 1,
    lowCount: 0,
    loadsCount: 2,
  },
  {
    vehicleId: 'v3',
    plate: 'LMN-456',
    driverName: 'Luis',
    score: 0,
    criticalCount: 0,
    mediumCount: 0,
    lowCount: 0,
    loadsCount: 1,
  },
];

describe('VehicleRiskList', () => {
  function setup(value: VehicleRisk[]) {
    const fixture = TestBed.createComponent(VehicleRiskList);
    fixture.componentRef.setInput('items', value);
    const viewed: string[] = [];
    fixture.componentInstance.viewAlerts.subscribe((id) => viewed.push(id));
    return { fixture, viewed, el: fixture.nativeElement as HTMLElement };
  }

  it('shows plate, driver, score band and the counts', async () => {
    const { fixture, el } = setup(items);
    await fixture.whenStable();

    const first = el.querySelectorAll('tbody tr')[0];
    expect(first.textContent).toContain('ABC-123');
    expect(first.textContent).toContain('Ana');
    expect(first.textContent).toContain('14 · Alto');
    const badges = Array.from(el.querySelectorAll('tbody app-status-badge')).map((b) =>
      b.textContent?.trim(),
    );
    expect(badges).toEqual(['14 · Alto', '4 · Medio', '0 · Sin riesgo']);
  });

  it('uses the red, amber and green tones of the score', async () => {
    const { fixture, el } = setup(items);
    await fixture.whenStable();

    const badges = Array.from(el.querySelectorAll('tbody app-status-badge'));
    expect(badges[0].className).not.toContain('status-badge--');
    expect(badges[1].classList.contains('status-badge--warning')).toBe(true);
    expect(badges[2].classList.contains('status-badge--success')).toBe(true);
  });

  it('emits the vehicle whose alerts were requested', async () => {
    const { fixture, viewed, el } = setup(items);
    await fixture.whenStable();
    (el.querySelectorAll('tbody tr')[1].querySelector('button') as HTMLButtonElement).click();

    expect(viewed).toEqual(['v2']);
  });

  it('shows the empty state', async () => {
    const { fixture, el } = setup([]);
    await fixture.whenStable();

    expect(el.textContent).toContain('No hay vehículos con cargas en el periodo.');
  });
});
