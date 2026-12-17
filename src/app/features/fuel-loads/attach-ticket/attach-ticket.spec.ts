import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { FuelLoad } from '../fuel-load.model';
import { FuelLoadsService } from '../fuel-loads.service';
import { AttachTicket } from './attach-ticket';

const UUID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const LOAD = { id: 'l1', hasTicket: false } as FuelLoad;

describe('AttachTicket', () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });
  afterEach(() => document.body.replaceChildren());

  async function setup(attach: () => ReturnType<FuelLoadsService['attachTicket']>) {
    const service = { attachTicket: vi.fn(attach) };
    TestBed.configureTestingModule({
      providers: [{ provide: FuelLoadsService, useValue: service }],
    });
    const fixture = TestBed.createComponent(AttachTicket);
    document.body.appendChild(fixture.nativeElement);
    fixture.componentRef.setInput('load', LOAD);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const attached = vi.fn();
    fixture.componentInstance.attached.subscribe(attached);
    const uuid = el.querySelector<HTMLInputElement>('#tk-uuid')!;
    uuid.value = UUID;
    uuid.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    el.querySelector('dialog form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    await fixture.whenStable();
    return { el, service, attached };
  }

  it('saves the ticket and emits the updated load', async () => {
    const updated = { ...LOAD, hasTicket: true } as FuelLoad;
    const { service, attached } = await setup(() => of(updated));

    expect(service.attachTicket).toHaveBeenCalledWith('l1', { ticketUuid: UUID });
    expect(attached).toHaveBeenCalledWith(updated);
  });

  it('keeps the dialog open and shows the server field errors', async () => {
    const { el, attached } = await setup(() =>
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { errors: { ticketUuid: ['La carga ya tiene ticket.'] } },
          }),
      ),
    );

    expect(attached).not.toHaveBeenCalled();
    expect(el.querySelector('dialog')?.open).toBe(true);
    expect(el.textContent).toContain('La carga ya tiene ticket.');
    expect(el.querySelector('app-api-error-notice')).toBeNull();
  });

  it('shows a generic message when the failure has no field errors', async () => {
    const { el } = await setup(() => throwError(() => new HttpErrorResponse({ status: 500 })));

    expect(el.querySelector('app-api-error-notice')?.textContent).toContain(
      'No se pudo adjuntar el ticket.',
    );
  });
});
