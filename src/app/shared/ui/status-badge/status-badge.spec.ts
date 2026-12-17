import { TestBed } from '@angular/core/testing';
import { StatusBadge } from './status-badge';

describe('StatusBadge', () => {
  it('renders the label as text', () => {
    const fixture = TestBed.createComponent(StatusBadge);
    fixture.componentRef.setInput('label', 'Sin conductor');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe('Sin conductor');
  });

  it('uses the neutral tone only when asked', () => {
    const fixture = TestBed.createComponent(StatusBadge);
    fixture.componentRef.setInput('label', 'Alerta · Baja');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.classList.contains('status-badge--info')).toBe(false);

    fixture.componentRef.setInput('tone', 'info');
    fixture.detectChanges();
    expect(el.classList.contains('status-badge--info')).toBe(true);
  });

  it.each(['warning', 'success'] as const)('supports the %s tone', (tone) => {
    const fixture = TestBed.createComponent(StatusBadge);
    fixture.componentRef.setInput('label', '4 · Medio');
    fixture.componentRef.setInput('tone', tone);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).classList.contains(`status-badge--${tone}`)).toBe(
      true,
    );
  });
});
