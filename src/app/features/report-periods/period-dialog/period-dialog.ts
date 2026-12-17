import { Component, ElementRef, effect, input, output, signal, viewChild } from '@angular/core';
import { FormField, form, max, min, required, submit } from '@angular/forms/signals';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import {
  MAX_PERIOD_DAYS,
  MIN_PERIOD_DAYS,
  ReportPeriod,
  UpdateReportPeriodRequest,
} from '../report-period.model';

interface PeriodDialogValue {
  days: number | null;
  isDefault: boolean;
}

const RANGE_MESSAGE = `Los días deben estar entre ${MIN_PERIOD_DAYS} y ${MAX_PERIOD_DAYS}.`;

/**
 * Small modal to add or edit a period. It does not call the API: the parent saves the
 * request and feeds back `busy`, `errorMessage` and `serverErrors`. An empty `period`
 * means «add».
 */
@Component({
  imports: [ApiErrorNotice, FormField, FormFieldWrapper],
  selector: 'app-period-dialog',
  styleUrl: './period-dialog.scss',
  templateUrl: './period-dialog.html',
})
export class PeriodDialog {
  readonly open = input(false);
  readonly period = input<ReportPeriod | null>(null);
  readonly scopeLabel = input('');
  readonly busy = input(false);
  readonly errorMessage = input<string | null>(null);
  readonly serverErrors = input<Record<string, string[]>>({});
  readonly submitted = output<UpdateReportPeriodRequest>();
  readonly cancelled = output();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private returnFocus: HTMLElement | null = null;

  protected readonly value = signal<PeriodDialogValue>({ days: null, isDefault: false });
  protected readonly form = form(this.value, (path) => {
    required(path.days, { message: 'Indica los días.' });
    min(path.days, MIN_PERIOD_DAYS, { message: RANGE_MESSAGE });
    max(path.days, MAX_PERIOD_DAYS, { message: RANGE_MESSAGE });
  });

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open() && !dialog.open) {
        this.returnFocus = document.activeElement as HTMLElement | null;
        const period = this.period();
        this.value.set({ days: period?.days ?? null, isDefault: period?.isDefault ?? false });
        this.form().reset();
        dialog.showModal();
        dialog.querySelector<HTMLElement>('#period-days-input')?.focus();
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
      if (value.days !== null) {
        this.submitted.emit({ days: value.days, isDefault: value.isDefault });
      }
      return undefined;
    });
  }
}
