import { Component, ElementRef, effect, input, output, signal, viewChild } from '@angular/core';
import { FormField, form, max, min, required, submit, validate } from '@angular/forms/signals';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { AttachTicketRequest } from '../fuel-load.model';

interface TicketDialogValue {
  ticketUuid: string;
  ticketAmount: number | null;
}

const EMPTY_VALUE: TicketDialogValue = { ticketUuid: '', ticketAmount: null };
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_AMOUNT = 9_999_999_999.99;

/**
 * Small modal to attach the CFDI to a load without ticket. It does not call the API: the parent
 * saves the request and feeds back `busy`, `errorMessage` and `serverErrors`. Focus moves to the
 * UUID on open and returns to the opener on close.
 */
@Component({
  imports: [ApiErrorNotice, FormField, FormFieldWrapper],
  selector: 'app-ticket-dialog',
  styleUrl: './ticket-dialog.scss',
  templateUrl: './ticket-dialog.html',
})
export class TicketDialog {
  readonly open = input(false);
  readonly busy = input(false);
  readonly errorMessage = input<string | null>(null);
  readonly serverErrors = input<Record<string, string[]>>({});
  readonly submitted = output<AttachTicketRequest>();
  readonly cancelled = output();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private returnFocus: HTMLElement | null = null;

  protected readonly value = signal<TicketDialogValue>({ ...EMPTY_VALUE });
  protected readonly form = form(this.value, (path) => {
    validate(path.ticketUuid, ({ value }) => {
      const uuid = value().trim();
      return uuid === '' || UUID_PATTERN.test(uuid)
        ? undefined
        : { kind: 'uuid', message: 'El UUID del CFDI no tiene un formato válido.' };
    });
    required(path.ticketUuid, { message: 'El UUID del CFDI es obligatorio.' });
    min(path.ticketAmount, 0, { message: 'El monto del ticket no puede ser negativo.' });
    max(path.ticketAmount, MAX_AMOUNT, { message: 'El monto excede el máximo permitido.' });
  });

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open() && !dialog.open) {
        this.returnFocus = document.activeElement as HTMLElement | null;
        this.value.set({ ...EMPTY_VALUE });
        this.form().reset();
        dialog.showModal();
        dialog.querySelector<HTMLElement>('#tk-uuid')?.focus();
      } else if (!this.open() && dialog.open) {
        dialog.close();
        this.returnFocus?.focus();
      }
    });
  }

  protected errorsFor(field: string): string[] {
    return this.serverErrors()[field] ?? [];
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.cancelled.emit();
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy()) {
      return;
    }
    await submit(this.form, async () => {
      const value = this.value();
      this.submitted.emit({
        ticketUuid: value.ticketUuid.trim(),
        ...(value.ticketAmount === null ? {} : { ticketAmount: value.ticketAmount }),
      });
      return undefined;
    });
  }
}
