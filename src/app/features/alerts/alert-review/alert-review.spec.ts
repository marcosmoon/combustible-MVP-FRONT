import { HttpErrorResponse } from '@angular/common/http';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { makeAlert, polyfillDialog } from '../../fuel-loads/fuel-load.testing';
import { AlertItem, ReviewAlertRequest } from '../alert.model';
import { AlertsService } from '../alerts.service';
import { AlertReview } from './alert-review';

@Component({
  imports: [AlertReview],
  template: `
    <app-alert-review
      [reviewId]="reviewId()"
      [reopenId]="reopenId()"
      (updated)="updated.push($event)"
      (closed)="closed = closed + 1"
    />
  `,
})
class Host {
  readonly reviewId = signal<string | null>(null);
  readonly reopenId = signal<string | null>(null);
  readonly updated: AlertItem[] = [];
  closed = 0;
}

describe('AlertReview', () => {
  beforeAll(polyfillDialog);
  afterEach(() => document.body.replaceChildren());

  function setup(overrides: {
    review?: (id: string, request: ReviewAlertRequest) => Observable<AlertItem>;
    reopen?: (id: string) => Observable<AlertItem>;
  }) {
    const service = {
      review: vi.fn(overrides.review ?? (() => of(makeAlert()))),
      reopen: vi.fn(overrides.reopen ?? (() => of(makeAlert()))),
    };
    TestBed.configureTestingModule({ providers: [{ provide: AlertsService, useValue: service }] });
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    return {
      fixture,
      host: fixture.componentInstance,
      service,
      el: fixture.nativeElement as HTMLElement,
    };
  }

  async function submitNote(
    fixture: { whenStable(): Promise<void> },
    el: HTMLElement,
    note: string,
  ) {
    const reason = el.querySelector<HTMLSelectElement>('#rv-reason')!;
    reason.value = 'Justified';
    reason.dispatchEvent(new Event('input'));
    const input = el.querySelector<HTMLTextAreaElement>('#rv-note')!;
    input.value = note;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    el.querySelector('app-review-dialog form')!.dispatchEvent(
      new Event('submit', { cancelable: true }),
    );
    await fixture.whenStable();
    await fixture.whenStable();
  }

  it('reviews the alert and emits the updated one', async () => {
    const reviewed = makeAlert({ status: 'Reviewed', reviewNote: 'Justificada' });
    const { fixture, host, service, el } = setup({ review: () => of(reviewed) });
    host.reviewId.set('k1');
    await fixture.whenStable();
    await submitNote(fixture, el, 'Justificada');

    expect(service.review).toHaveBeenCalledWith('k1', { reason: 'Justified', note: 'Justificada' });
    expect(host.updated).toEqual([reviewed]);
  });

  it('shows the field error of a 400 on the note', async () => {
    const { fixture, host, el } = setup({
      review: () =>
        throwError(
          () =>
            new HttpErrorResponse({
              status: 400,
              error: { errors: { note: ['El motivo es obligatorio (1 a 140 caracteres).'] } },
            }),
        ),
    });
    host.reviewId.set('k1');
    await fixture.whenStable();
    await submitNote(fixture, el, 'x');

    expect(host.updated).toEqual([]);
    expect(el.querySelector('app-review-dialog .form-field__errors')?.textContent).toContain(
      'El motivo es obligatorio (1 a 140 caracteres).',
    );
  });

  it('shows a generic notice when the review fails', async () => {
    const { fixture, host, el } = setup({
      review: () => throwError(() => new HttpErrorResponse({ status: 500 })),
    });
    host.reviewId.set('k1');
    await fixture.whenStable();
    await submitNote(fixture, el, 'x');

    expect(el.querySelector('app-review-dialog [role="alert"]')?.textContent).toContain(
      'No se pudo marcar la alerta como revisada.',
    );
  });

  it('asks for confirmation and reopens the alert', async () => {
    const reopened = makeAlert();
    const { fixture, host, service, el } = setup({ reopen: () => of(reopened) });
    host.reopenId.set('k1');
    await fixture.whenStable();

    expect(el.querySelector('app-confirm-dialog dialog')?.hasAttribute('open')).toBe(true);
    (el.querySelector('app-confirm-dialog .btn--danger') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(service.reopen).toHaveBeenCalledWith('k1');
    expect(host.updated).toEqual([reopened]);
  });

  it('closes and shows the notice when the reopen fails', async () => {
    const { fixture, host, el } = setup({
      reopen: () => throwError(() => new HttpErrorResponse({ status: 500 })),
    });
    host.reopenId.set('k1');
    await fixture.whenStable();
    (el.querySelector('app-confirm-dialog .btn--danger') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(host.closed).toBe(1);
    expect(el.querySelector('app-alert-review > app-api-error-notice')?.textContent).toContain(
      'No se pudo reabrir la alerta.',
    );
  });
});
