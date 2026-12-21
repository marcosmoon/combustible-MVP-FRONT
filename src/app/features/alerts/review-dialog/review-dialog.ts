import { Component, ElementRef, effect, input, output, signal, viewChild } from '@angular/core';
import { FormField, form, maxLength, required, submit } from '@angular/forms/signals';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { ALERT_REVIEW_REASON_LABELS, AlertReviewReason } from '../../fuel-loads/fuel-load.model';
import { MAX_REVIEW_NOTE_LENGTH, ReviewAlertRequest } from '../alert.model';

interface ReviewDialogValue {
  reason: AlertReviewReason | '';
  note: string;
}

const EMPTY_VALUE: ReviewDialogValue = { reason: '', note: '' };

/**
 * Modal to mark an alert as reviewed with a reason category and a comment (max 140 characters). It does not call
 * the API: the parent saves the request and feeds back `busy`, `errorMessage` and `serverErrors`.
 * Focus moves to the reason on open and returns to the opener on close.
 */
@Component({
  imports: [ApiErrorNotice, FormField, FormFieldWrapper],
  selector: 'app-review-dialog',
  styleUrl: './review-dialog.scss',
  templateUrl: './review-dialog.html',
})
export class ReviewDialog {
  readonly open = input(false);
  readonly busy = input(false);
  readonly errorMessage = input<string | null>(null);
  readonly serverErrors = input<Record<string, string[]>>({});
  readonly submitted = output<ReviewAlertRequest>();
  readonly cancelled = output();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private returnFocus: HTMLElement | null = null;

  protected readonly maxLength = MAX_REVIEW_NOTE_LENGTH;
  protected readonly reasons = Object.entries(ALERT_REVIEW_REASON_LABELS) as [
    AlertReviewReason,
    string,
  ][];
  protected readonly value = signal<ReviewDialogValue>({ ...EMPTY_VALUE });
  protected readonly form = form(this.value, (path) => {
    required(path.reason, { message: 'Elige el motivo.' });
    required(path.note, { message: 'El comentario es obligatorio.' });
    maxLength(path.note, MAX_REVIEW_NOTE_LENGTH, {
      message: `Máximo ${MAX_REVIEW_NOTE_LENGTH} caracteres.`,
    });
  });

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open() && !dialog.open) {
        this.returnFocus = document.activeElement as HTMLElement | null;
        this.value.set({ ...EMPTY_VALUE });
        this.form().reset();
        dialog.showModal();
        dialog.querySelector<HTMLElement>('#rv-reason')?.focus();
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
      const { reason, note } = this.value();
      if (reason !== '') {
        this.submitted.emit({ reason, note: note.trim() });
      }
      return undefined;
    });
  }
}
