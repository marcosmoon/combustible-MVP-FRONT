import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { ReportPeriod } from '../report-period.model';
import { ReportPeriodsService } from '../report-periods.service';
import { periodsOf } from '../report-periods.testing';
import { PeriodSection } from './period-section';

@Component({
  imports: [PeriodSection],
  template: `<app-period-section scope="Dashboard" title="Panel" [editable]="editable" />`,
})
class Host {
  editable = true;
}

function problem(errors: Record<string, string[]>): HttpErrorResponse {
  return new HttpErrorResponse({ status: 400, error: { errors } });
}

describe('PeriodSection', () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  function setup(editable = true, items: ReportPeriod[] = periodsOf('Dashboard', 30, [7, 30])) {
    const service = {
      list: vi.fn((): Observable<ReportPeriod[]> => of(items)),
      create: vi.fn((): Observable<ReportPeriod> => of(items[0])),
      update: vi.fn((): Observable<ReportPeriod> => of(items[0])),
      delete: vi.fn((): Observable<void> => of(undefined)),
    };
    TestBed.configureTestingModule({
      providers: [{ provide: ReportPeriodsService, useValue: service }],
    });
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.editable = editable;
    document.body.appendChild(fixture.nativeElement);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, service, el };
  }

  function button(el: HTMLElement, text: string): HTMLButtonElement {
    return Array.from(el.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === text,
    ) as HTMLButtonElement;
  }

  async function fillAndSave(
    fixture: { whenStable(): Promise<void> },
    el: HTMLElement,
    days: string,
  ) {
    const input = el.querySelector('#period-days-input') as HTMLInputElement;
    input.value = days;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    el.querySelector('dialog form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  afterEach(() => document.body.replaceChildren());

  it('lists the periods as «N días» with the default badge', async () => {
    const { fixture, service, el } = setup();
    await fixture.whenStable();

    expect(service.list).toHaveBeenCalledWith('Dashboard');
    const rows = Array.from(el.querySelectorAll('tbody tr'));
    expect(rows.map((r) => r.querySelector('td')?.textContent?.trim())).toEqual([
      '7 días',
      '30 días',
    ]);
    expect(rows[1].textContent).toContain('Predeterminado');
    expect(rows[0].textContent).not.toContain('Predeterminado');
  });

  it('is read-only when not editable', async () => {
    const { fixture, el } = setup(false);
    await fixture.whenStable();

    expect(el.querySelector('tbody')).not.toBeNull();
    expect(el.textContent).not.toContain('Agregar periodo');
    expect(el.textContent).not.toContain('Editar');
    expect(el.querySelector('dialog')).toBeNull();
  });

  it('shows the notice when the list fails', async () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ReportPeriodsService,
          useValue: { list: () => throwError(() => new HttpErrorResponse({ status: 500 })) },
        },
      ],
    });
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('adds a period for its scope and reloads', async () => {
    const { fixture, service, el } = setup();
    await fixture.whenStable();
    button(el, 'Agregar periodo').click();
    await fixture.whenStable();
    await fillAndSave(fixture, el, '14');

    expect(service.create).toHaveBeenCalledWith({ scope: 'Dashboard', days: 14, isDefault: false });
    expect(service.list).toHaveBeenCalledTimes(2);
    expect(el.querySelector('dialog')?.open).toBe(false);
  });

  it('edits a period', async () => {
    const { fixture, service, el } = setup();
    await fixture.whenStable();
    button(el, 'Editar').click();
    await fixture.whenStable();
    await fillAndSave(fixture, el, '10');

    expect(service.update).toHaveBeenCalledWith('Dashboard-7', { days: 10, isDefault: false });
    expect(service.list).toHaveBeenCalledTimes(2);
  });

  it('shows the server field error in the dialog and keeps it open', async () => {
    const { fixture, service, el } = setup();
    service.create.mockReturnValue(throwError(() => problem({ days: ['Ya existe ese periodo.'] })));
    await fixture.whenStable();
    button(el, 'Agregar periodo').click();
    await fixture.whenStable();
    await fillAndSave(fixture, el, '7');

    expect(el.querySelector('dialog')?.open).toBe(true);
    expect(el.querySelector('#period-days-input-error')?.textContent).toContain(
      'Ya existe ese periodo.',
    );
  });

  it('asks for confirmation before deleting and then reloads', async () => {
    const { fixture, service, el } = setup();
    await fixture.whenStable();
    button(el, 'Eliminar').click();
    await fixture.whenStable();
    expect(service.delete).not.toHaveBeenCalled();

    const confirm = Array.from(el.querySelectorAll('dialog button')).find(
      (b) => b.textContent?.trim() === 'Eliminar',
    ) as HTMLButtonElement;
    confirm.click();
    await fixture.whenStable();

    expect(service.delete).toHaveBeenCalledWith('Dashboard-7');
    expect(service.list).toHaveBeenCalledTimes(2);
  });

  it('shows the API error when the last period cannot be deleted', async () => {
    const { fixture, service, el } = setup();
    service.delete.mockReturnValue(
      throwError(() => problem({ id: ['Debe quedar al menos un periodo.'] })),
    );
    await fixture.whenStable();
    button(el, 'Eliminar').click();
    await fixture.whenStable();
    (
      Array.from(el.querySelectorAll('dialog button')).find(
        (b) => b.textContent?.trim() === 'Eliminar',
      ) as HTMLButtonElement
    ).click();
    await fixture.whenStable();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'Debe quedar al menos un periodo.',
    );
  });
});
