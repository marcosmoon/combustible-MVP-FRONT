import { TestBed } from '@angular/core/testing';
import { DeviationBar } from './deviation-bar';

describe('DeviationBar', () => {
  function setup(deviation: number | null, tolerance = 10) {
    const fixture = TestBed.createComponent(DeviationBar);
    fixture.componentRef.setInput('deviationPercent', deviation);
    fixture.componentRef.setInput('toleranceMarkPercent', tolerance);
    return fixture;
  }

  it('shows "Sin datos" without deviation', async () => {
    const fixture = setup(null);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Sin datos');
    expect((fixture.nativeElement as HTMLElement).querySelector('.deviation__fill')).toBeNull();
  });

  it('grows a negative deviation to the left of the center', async () => {
    const fixture = setup(-20);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const fill = el.querySelector<HTMLElement>('.deviation__fill')!;

    expect(fill.style.width).toBe('20%');
    expect(fill.style.left).toBe('30%');
    expect(fill.classList.contains('deviation__fill--negative')).toBe(true);
    expect(el.querySelector('.deviation__value')?.textContent?.trim()).toBe('-20.0 %');
  });

  it('grows a positive deviation to the right of the center', async () => {
    const fixture = setup(15);
    await fixture.whenStable();
    const fill = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '.deviation__fill',
    )!;

    expect(fill.style.width).toBe('15%');
    expect(fill.style.left).toBe('50%');
    expect(fill.classList.contains('deviation__fill--negative')).toBe(false);
  });

  it('draws the tolerance mark left of the center', async () => {
    const fixture = setup(-5, 10);
    await fixture.whenStable();
    const mark = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '.deviation__mark',
    )!;

    expect(mark.style.left).toBe('40%');
  });

  it('clamps a huge deviation to the end of the bar and keeps the exact number', async () => {
    const fixture = setup(-180);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector<HTMLElement>('.deviation__fill')!.style.width).toBe('50%');
    expect(el.querySelector('.deviation__value')?.textContent?.trim()).toBe('-180.0 %');
  });

  it('describes the bar for screen readers', async () => {
    const fixture = setup(-12.5, 10);
    await fixture.whenStable();

    expect(
      (fixture.nativeElement as HTMLElement)
        .querySelector('[role="img"]')
        ?.getAttribute('aria-label'),
    ).toBe('Desvío -12.5 %; tolerancia 10 %');
  });
});
