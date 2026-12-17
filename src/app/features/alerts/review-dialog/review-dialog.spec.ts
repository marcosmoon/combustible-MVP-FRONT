import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { polyfillDialog } from '../../fuel-loads/fuel-load.testing';
import { ReviewAlertRequest } from '../alert.model';
import { ReviewDialog } from './review-dialog';

@Component({
  imports: [ReviewDialog],
  template: `
    <button type="button" id="opener">Abrir</button>
    <app-review-dialog
      [open]="open()"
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
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly fieldErrors = signal<Record<string, string[]>>({});
  readonly submitted: ReviewAlertRequest[] = [];
  cancelled = 0;
}

describe('ReviewDialog', () => {
  beforeAll(polyfillDialog);
  afterEach(() => document.body.replaceChildren());

  async function setup() {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    return { fixture, host: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }

  async function type(fixture: { whenStable(): Promise<void> }, el: HTMLElement, value: string) {
    const note = el.querySelector<HTMLTextAreaElement>('#rv-note')!;
    note.value = value;
    note.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function submit(fixture: { whenStable(): Promise<void> }, el: HTMLElement) {
    el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    await fixture.whenStable();
  }

  it('opens the modal with the required reason focused', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    await fixture.whenStable();

    expect(el.querySelector('dialog')?.hasAttribute('open')).toBe(true);
    expect(el.querySelector('label')?.textContent).toContain('Motivo de la revisión');
    expect(document.activeElement?.id).toBe('rv-note');
  });

  it('does not submit without a reason and shows the error', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    await submit(fixture, el);

    expect(host.submitted).toEqual([]);
    expect(el.querySelector('.form-field__errors')?.textContent).toContain(
      'El motivo es obligatorio.',
    );
  });

  it('rejects more than 140 characters', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    await type(fixture, el, 'x'.repeat(141));
    await submit(fixture, el);

    expect(host.submitted).toEqual([]);
    expect(el.querySelector('.form-field__errors')?.textContent).toContain(
      'Máximo 140 caracteres.',
    );
  });

  it('emits the trimmed reason', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    await type(fixture, el, '  Justificada por ruta alterna  ');
    await submit(fixture, el);

    expect(host.submitted).toEqual([{ note: 'Justificada por ruta alterna' }]);
  });

  it('shows the server field error and the notice', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    host.fieldErrors.set({ note: ['El motivo no puede estar vacío.'] });
    host.error.set('No se pudo guardar.');
    await fixture.whenStable();

    expect(el.querySelector('.form-field__errors')?.textContent).toContain(
      'El motivo no puede estar vacío.',
    );
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('No se pudo guardar.');
  });

  it('does not submit twice while busy', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    host.busy.set(true);
    await fixture.whenStable();
    await type(fixture, el, 'Motivo');
    await submit(fixture, el);

    expect(host.submitted).toEqual([]);
  });

  it('emits cancelled and returns the focus to the opener on close', async () => {
    const { fixture, host, el } = await setup();
    const opener = el.querySelector<HTMLButtonElement>('#opener')!;
    opener.focus();
    host.open.set(true);
    await fixture.whenStable();
    const cancel = Array.from(el.querySelectorAll('dialog button')).find(
      (b) => b.textContent?.trim() === 'Cancelar',
    ) as HTMLButtonElement;
    cancel.click();
    host.open.set(false);
    await fixture.whenStable();

    expect(host.cancelled).toBe(1);
    expect(el.querySelector('dialog')?.hasAttribute('open')).toBe(false);
    expect(document.activeElement).toBe(opener);
  });
});
