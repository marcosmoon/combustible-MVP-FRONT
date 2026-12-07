import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Pagination } from './pagination';

@Component({
  imports: [Pagination],
  template: `<app-pagination
    [page]="page()"
    [pageSize]="20"
    [total]="45"
    [disabled]="disabled()"
    (pageChange)="last = $event"
  />`,
})
class Host {
  page = signal(2);
  disabled = signal(false);
  last = 0;
}

describe('Pagination', () => {
  async function setup() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const buttons = () => Array.from(el.querySelectorAll('button'));
    return { fixture, el, buttons };
  }

  it('shows the summary in a labelled nav', async () => {
    const { el } = await setup();
    expect(el.querySelector('nav')?.getAttribute('aria-label')).toBe('Paginación');
    expect(el.textContent).toContain('Página 2 de 3 · 45 registros');
  });

  it('emits the previous and next pages', async () => {
    const { fixture, buttons } = await setup();
    buttons()[0].click();
    expect(fixture.componentInstance.last).toBe(1);
    buttons()[1].click();
    expect(fixture.componentInstance.last).toBe(3);
  });

  it('disables the buttons at the bounds', async () => {
    const { fixture, buttons } = await setup();
    fixture.componentInstance.page.set(1);
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    expect(buttons()[0].disabled).toBe(true);
    expect(buttons()[1].disabled).toBe(false);

    fixture.componentInstance.page.set(3);
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    expect(buttons()[1].disabled).toBe(true);
  });

  it('disables both buttons when disabled', async () => {
    const { fixture, buttons } = await setup();
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    expect(buttons().every((button) => button.disabled)).toBe(true);
  });
});
