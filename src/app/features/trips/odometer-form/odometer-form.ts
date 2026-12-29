import { DecimalPipe } from '@angular/common';
import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { FormField, form, maxLength, required, submit } from '@angular/forms/signals';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { SetOdometerRequest, Trip } from '../trip.model';

interface OdometerValue {
  odometerStart: number | null;
  odometerEnd: number | null;
  explanation: string;
}

/** Departure and return readings of a trip, with the explanation of a deviation. */
@Component({
  imports: [DecimalPipe, FormField, FormFieldWrapper],
  selector: 'app-odometer-form',
  templateUrl: './odometer-form.html',
})
export class OdometerForm {
  readonly trip = input.required<Trip>();
  readonly busy = input(false);
  /** Company margin for a deviation, in percent; null while it loads. */
  readonly marginPercent = input<number | null>(null);

  protected readonly explanationHint = computed(() => {
    const margin = this.marginPercent();
    const hint =
      'Solo es obligatoria si los km reales se desvían de lo previsto más del margen de tu empresa';
    return margin === null ? `${hint}.` : `${hint} (${margin} %).`;
  });
  readonly serverErrors = input<Record<string, string[]>>({});
  readonly saved = output<SetOdometerRequest>();
  readonly cancelled = output();

  private readonly value = linkedSignal<Trip, OdometerValue>({
    source: this.trip,
    computation: (trip) => ({
      odometerStart: trip.odometerStart,
      odometerEnd: trip.odometerEnd,
      explanation: trip.explanation ?? '',
    }),
  });

  protected readonly form = form(this.value, (path) => {
    required(path.odometerStart, { message: 'Captura el odómetro de salida.' });
    maxLength(path.explanation, 250, { message: 'Máximo 250 caracteres.' });
  });

  protected errorsFor(field: string): string[] {
    return this.serverErrors()[field] ?? [];
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.form, async () => {
      const value = this.value();
      this.saved.emit({
        odometerStart: value.odometerStart ?? 0,
        odometerEnd: value.odometerEnd,
        explanation: value.explanation.trim() || null,
      });
      return undefined;
    });
  }
}
