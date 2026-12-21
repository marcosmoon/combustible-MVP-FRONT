import { Component, inject, input, output, signal } from '@angular/core';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { ConfirmDialog } from '../../../shared/ui/confirm-dialog/confirm-dialog';
import { AlertItem, ReviewAlertRequest } from '../alert.model';
import { AlertsService } from '../alerts.service';
import { ReviewDialog } from '../review-dialog/review-dialog';

const REVIEW_ERROR = 'No se pudo marcar la alerta como revisada. Intenta de nuevo.';
const REOPEN_ERROR = 'No se pudo reabrir la alerta. Intenta de nuevo.';

/**
 * Container of the review and reopen flows, shared by the alerts list and the load detail.
 * `reviewId` opens the reason dialog, `reopenId` the confirmation; the host clears both on
 * `closed` or `updated` and refreshes its data.
 */
@Component({
  imports: [ApiErrorNotice, ConfirmDialog, ReviewDialog],
  selector: 'app-alert-review',
  template: `
    <app-review-dialog
      [open]="reviewId() !== null"
      [busy]="busy()"
      [errorMessage]="errorMessage()"
      [serverErrors]="serverErrors()"
      (submitted)="review($event)"
      (cancelled)="close()"
    />
    <app-confirm-dialog
      [open]="reopenId() !== null"
      title="Reabrir alerta"
      message="La alerta volverá a estar abierta y se borrará el motivo de la revisión."
      confirmLabel="Reabrir"
      [busy]="busy()"
      (confirmed)="reopen()"
      (cancelled)="close()"
    />
    @if (reopenError(); as message) {
      <app-api-error-notice [message]="message" />
    }
  `,
})
export class AlertReview {
  private readonly service = inject(AlertsService);

  readonly reviewId = input<string | null>(null);
  readonly reopenId = input<string | null>(null);
  readonly updated = output<AlertItem>();
  readonly closed = output();

  protected readonly busy = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});
  protected readonly reopenError = signal<string | null>(null);

  protected review(request: ReviewAlertRequest): void {
    const id = this.reviewId();
    if (id === null || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.errorMessage.set(null);
    this.serverErrors.set({});
    this.service.review(id, request).subscribe({
      next: (alert) => {
        this.busy.set(false);
        this.updated.emit(alert);
      },
      error: (error: unknown) => {
        const failure = toSaveError(error, ['reason', 'note'], REVIEW_ERROR);
        this.busy.set(false);
        this.serverErrors.set(failure.fieldErrors);
        this.errorMessage.set(failure.message);
      },
    });
  }

  protected reopen(): void {
    const id = this.reopenId();
    if (id === null || this.busy()) {
      return;
    }
    this.busy.set(true);
    this.reopenError.set(null);
    this.service.reopen(id).subscribe({
      next: (alert) => {
        this.busy.set(false);
        this.updated.emit(alert);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.reopenError.set(toSaveError(error, [], REOPEN_ERROR).message);
        this.closed.emit();
      },
    });
  }

  protected close(): void {
    this.errorMessage.set(null);
    this.serverErrors.set({});
    this.reopenError.set(null);
    this.closed.emit();
  }
}
