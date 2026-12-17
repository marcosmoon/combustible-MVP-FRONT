import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ReportPeriod, UpdateReportPeriodRequest } from '../report-period.model';
import { PeriodDialog } from './period-dialog';

@Component({
  imports: [PeriodDialog],
  template: `
    <app-period-dialog
      [open]="open()"
      [period]="period()"
      [busy]="busy()"
      [errorMessage]="error()"
      [serverErrors]="fieldErrors()"
      (submitted)="submitted.push($event)"
      (cancelled)="cancelled = cancelled + 1"
    />
  `,
})
class Host {
  readonly open = signal(false);
  readonly period = signal<ReportPeriod | null>(null);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly fieldErrors = signal<Record<string, string[]>>({});
  readonly submitted: UpdateReportPeriodRequest[] = [];
  cancelled = 0;
}

describe('PeriodDialog', () => {
  beforeAll(() => {
    // jsdom does not implement the modal methods of <dialog>.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  async function setup() {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    return { fixture, host: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }

  async function fillDays(fixture: { whenStable(): Promise<void> }, el: HTMLElement, v: string) {
    const input = el.querySelector('#period-days-input') as HTMLInputElement;
    input.value = v;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  function submit(el: HTMLElement): void {
    el.querySelector('dialog form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  afterEach(() => document.body.replaceChildren());

  it('opens empty to add a period and focuses the days', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    await fixture.whenStable();

    expect(el.querySelector('dialog')?.open).toBe(true);
    expect(el.querySelector('h2')?.textContent).toContain('Agregar periodo');
    expect((el.querySelector('#period-days-input') as HTMLInputElement).value).toBe('');
    expect(document.activeElement?.id).toBe('period-days-input');
  });

  it('opens with the values of the period to edit', async () => {
    const { fixture, host, el } = await setup();
    host.period.set({ id: 'p1', scope: 'Dashboard', days: 30, isDefault: true });
    host.open.set(true);
    await fixture.whenStable();

    expect(el.querySelector('h2')?.textContent).toContain('Editar periodo');
    expect((el.querySelector('#period-days-input') as HTMLInputElement).value).toBe('30');
    expect((el.querySelector('#period-default-input') as HTMLInputElement).checked).toBe(true);
  });

  it('requires the days and does not emit', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    submit(el);
    await fixture.whenStable();

    expect(host.submitted).toEqual([]);
    expect(el.textContent).toContain('Indica los días.');
  });

  it('rejects days out of range', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    await fillDays(fixture, el, '400');
    submit(el);
    await fixture.whenStable();

    expect(host.submitted).toEqual([]);
    expect(el.textContent).toContain('entre 1 y 365');
  });

  it('emits the days and the default flag', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    await fillDays(fixture, el, '45');
    (el.querySelector('#period-default-input') as HTMLInputElement).click();
    await fixture.whenStable();
    submit(el);
    await fixture.whenStable();

    expect(host.submitted).toEqual([{ days: 45, isDefault: true }]);
  });

  it('shows the server errors in the field and the general notice', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    host.fieldErrors.set({ days: ['Ya existe ese periodo.'] });
    host.error.set('No se pudo guardar el periodo.');
    await fixture.whenStable();

    expect(el.querySelector('#period-days-input-error')?.textContent).toContain(
      'Ya existe ese periodo.',
    );
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('No se pudo guardar');
  });

  it('does not emit while busy and emits cancel', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    await fillDays(fixture, el, '45');
    host.busy.set(true);
    await fixture.whenStable();
    submit(el);
    await fixture.whenStable();
    expect(host.submitted).toEqual([]);

    (el.querySelector('.btn--secondary') as HTMLButtonElement).click();
    expect(host.cancelled).toBe(1);
  });
});
