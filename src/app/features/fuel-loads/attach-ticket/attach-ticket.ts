import { Component, inject, input, output, signal } from '@angular/core';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { AttachTicketRequest, FuelLoad } from '../fuel-load.model';
import { FuelLoadsService } from '../fuel-loads.service';
import { TicketDialog } from '../ticket-dialog/ticket-dialog';

const DEFAULT_ERROR = 'No se pudo adjuntar el ticket. Intenta de nuevo.';
const SERVER_FIELDS = ['ticketUuid', 'ticketAmount'] as const;

/**
 * Container of the "Adjuntar ticket" dialog: it is open while `load` is set, saves the ticket
 * and emits the load returned by the API (with its checks re-evaluated).
 */
@Component({
  imports: [TicketDialog],
  selector: 'app-attach-ticket',
  template: `
    <app-ticket-dialog
      [open]="load() !== null"
      [busy]="busy()"
      [errorMessage]="errorMessage()"
      [serverErrors]="serverErrors()"
      (submitted)="save($event)"
      (cancelled)="cancel()"
    />
  `,
})
export class AttachTicket {
  private readonly service = inject(FuelLoadsService);

  readonly load = input<FuelLoad | null>(null);
  readonly attached = output<FuelLoad>();
  readonly cancelled = output();

  protected readonly busy = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});

  protected save(request: AttachTicketRequest): void {
    const target = this.load();
    if (target === null || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.errorMessage.set(null);
    this.serverErrors.set({});
    this.service.attachTicket(target.id, request).subscribe({
      next: (updated) => {
        this.busy.set(false);
        this.attached.emit(updated);
      },
      error: (error: unknown) => {
        const failure = toSaveError(error, SERVER_FIELDS, DEFAULT_ERROR);
        this.busy.set(false);
        this.serverErrors.set(failure.fieldErrors);
        this.errorMessage.set(failure.message);
      },
    });
  }

  protected cancel(): void {
    this.errorMessage.set(null);
    this.serverErrors.set({});
    this.cancelled.emit();
  }
}
