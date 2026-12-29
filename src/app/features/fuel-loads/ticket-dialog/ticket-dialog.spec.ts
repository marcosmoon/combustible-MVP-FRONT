import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AttachTicketRequest } from '../fuel-load.model';
import { TicketDialog } from './ticket-dialog';

@Component({
  imports: [TicketDialog],
  template: `
    <button type="button" id="opener">Abrir</button>
    <app-ticket-dialog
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
  readonly submitted: AttachTicketRequest[] = [];
  cancelled = 0;
}

const UUID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

describe('TicketDialog', () => {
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

  async function fill(
    fixture: { whenStable(): Promise<void> },
    el: HTMLElement,
    id: string,
    value: string,
  ) {
    const input = el.querySelector(`#${id}`) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  function submit(el: HTMLElement): void {
    el.querySelector('dialog form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  afterEach(() => document.body.replaceChildren());

  it('opens the modal, focuses the UUID and shows the hints', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    await fixture.whenStable();

    expect(el.querySelector('dialog')?.open).toBe(true);
    expect(document.activeElement?.id).toBe('tk-uuid');
    expect(el.textContent).toContain('UUID del ticket (CFDI)');
    expect(el.textContent).toContain('Monto del ticket');
    expect(el.textContent).toContain('Si lo dejas vacío se usa el importe de la carga');
  });

  it('requires the UUID and rejects a malformed one', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    await fixture.whenStable();

    submit(el);
    await fixture.whenStable();
    expect(el.textContent).toContain('El UUID del CFDI es obligatorio.');

    await fill(fixture, el, 'tk-uuid', 'no-es-uuid');
    submit(el);
    await fixture.whenStable();
    expect(el.textContent).toContain('El UUID del CFDI no tiene un formato válido.');
    expect(host.submitted).toEqual([]);
  });

  it('emits only the UUID when the amount is empty', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    await fill(fixture, el, 'tk-uuid', ` ${UUID} `);
    submit(el);
    await fixture.whenStable();

    expect(host.submitted).toEqual([{ ticketUuid: UUID }]);
  });

  it('emits the amount when given and rejects a negative one', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    await fixture.whenStable();
    await fill(fixture, el, 'tk-uuid', UUID);
    await fill(fixture, el, 'tk-amount', '-1');
    submit(el);
    await fixture.whenStable();
    expect(el.textContent).toContain('El monto del ticket no puede ser negativo.');
    expect(host.submitted).toEqual([]);

    await fill(fixture, el, 'tk-amount', '812.5');
    submit(el);
    await fixture.whenStable();
    expect(host.submitted).toEqual([{ ticketUuid: UUID, ticketAmount: 812.5 }]);
  });

  it('shows the server errors in their field and the generic message', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    host.error.set('No se pudo adjuntar el ticket.');
    host.fieldErrors.set({
      ticketUuid: ['La carga ya tiene ticket.'],
      ticketAmount: ['El monto no es válido.'],
    });
    await fixture.whenStable();

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'No se pudo adjuntar el ticket.',
    );
    expect(el.textContent).toContain('La carga ya tiene ticket.');
    expect(el.textContent).toContain('El monto no es válido.');
  });

  it('does not submit while busy and emits cancelled', async () => {
    const { fixture, host, el } = await setup();
    host.open.set(true);
    host.busy.set(true);
    await fixture.whenStable();
    await fill(fixture, el, 'tk-uuid', UUID);
    submit(el);
    await fixture.whenStable();
    expect(host.submitted).toEqual([]);

    el.querySelector<HTMLButtonElement>('button.btn--secondary')?.click();
    expect(host.cancelled).toBe(1);
  });
});
