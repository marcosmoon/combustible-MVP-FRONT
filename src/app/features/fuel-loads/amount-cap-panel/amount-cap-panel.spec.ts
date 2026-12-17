import { TestBed } from '@angular/core/testing';
import { LoadCheck, LoadCheckValue } from '../fuel-load.model';
import { makeCheck } from '../fuel-load.testing';
import { AmountCapPanel } from './amount-cap-panel';

const values: LoadCheckValue[] = [
  { name: 'Distancia esperada', value: 560, unit: 'km', origin: 'Calculated' },
  { name: 'Rendimiento', value: 11.5, unit: 'km/L', origin: 'Catalog' },
  { name: 'Capacidad del tanque', value: 70, unit: 'L', origin: 'Catalog' },
  { name: 'Litros esperados', value: 48.7, unit: 'L', origin: 'Calculated' },
  { name: 'Precio de referencia', value: 25.49, unit: 'MXN/L', origin: 'Zone' },
  { name: 'Margen', value: 15, unit: '%', origin: 'ClientSettings' },
  { name: 'Monto tope', value: 1427.45, unit: 'MXN', origin: 'Calculated' },
  { name: 'Monto de la carga', value: 1500, unit: 'MXN', origin: 'Capture' },
];

describe('AmountCapPanel', () => {
  function setup(check: LoadCheck, amount = 1500, cap: number | null = 1427.45) {
    const fixture = TestBed.createComponent(AmountCapPanel);
    fixture.componentRef.setInput('check', check);
    fixture.componentRef.setInput('amount', amount);
    fixture.componentRef.setInput('amountCap', cap);
    return fixture;
  }

  it('lists the calculation steps in order with their origin', async () => {
    const fixture = setup(
      makeCheck({ control: 'AmountCap', result: 'Alert', severity: 'Critical', values }),
    );
    await fixture.whenStable();
    const steps = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.cap__step'),
    ).map((s) => s.textContent!.replace(/\s+/g, ' ').trim());

    expect(steps).toEqual([
      'Distancia esperada 560.00 km (Calculado)',
      'Rendimiento 11.50 km/L (CONUEE)',
      'Capacidad del tanque 70.00 L (CONUEE)',
      'Litros esperados 48.70 L (Calculado)',
      'Precio de referencia $25.490/L (Zona)',
      'Margen 15 % (Parámetro del cliente)',
      'Monto tope $1,427.45 (Calculado)',
    ]);
  });

  it('shows the load amount above the cap when the check alerted', async () => {
    const fixture = setup(
      makeCheck({ control: 'AmountCap', result: 'Alert', severity: 'Critical', values }),
    );
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement)
      .querySelector('.cap__conclusion')!
      .textContent!.replace(/\s+/g, ' ')
      .trim();

    expect(text).toBe('Monto de la carga $1,500.00 > tope $1,427.45');
  });

  it('shows the amount within the cap when the check passed', async () => {
    const fixture = setup(makeCheck({ control: 'AmountCap', result: 'Passed', values }), 1000);
    await fixture.whenStable();
    const text = (fixture.nativeElement as HTMLElement)
      .querySelector('.cap__conclusion')!
      .textContent!.replace(/\s+/g, ' ')
      .trim();

    expect(text).toBe('Monto de la carga $1,000.00 ≤ tope $1,427.45');
  });

  it('shows the reason when there is no calculation', async () => {
    const fixture = setup(
      makeCheck({
        control: 'AmountCap',
        result: 'NotEvaluated',
        reason: 'Sin precio de referencia.',
      }),
      1000,
      null,
    );
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Sin precio de referencia.');
    expect(el.querySelector('.cap__conclusion')).toBeNull();
  });
});
