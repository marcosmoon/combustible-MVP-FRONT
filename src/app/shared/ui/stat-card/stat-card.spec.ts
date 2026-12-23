import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StatCard } from './stat-card';

@Component({
  imports: [StatCard],
  template: `<dl><div app-stat-card label="Gasto" icon="money" [critical]="true">$10.00</div></dl>`,
})
class Host {}

describe('StatCard', () => {
  it('shows the label with its value and marks a critical one', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const card = (fixture.nativeElement as HTMLElement).querySelector('.kpi')!;

    expect(card.querySelector('dt')?.textContent?.trim()).toBe('Gasto');
    expect(card.querySelector('dd')?.textContent?.trim()).toBe('$10.00');
    expect(card.classList).toContain('kpi--critical');
  });
});
