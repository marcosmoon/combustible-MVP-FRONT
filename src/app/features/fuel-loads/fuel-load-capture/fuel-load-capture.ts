import { Component, inject, signal } from '@angular/core';
import {
  FormField,
  form,
  max,
  maxLength,
  min,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { FuelStation } from '../../stations-and-prices/stations/station.model';
import { CaptureFuelLoadRequest, FuelLoad } from '../fuel-load.model';
import { FuelLoadResult } from '../fuel-load-result/fuel-load-result';
import { FuelLoadsService } from '../fuel-loads.service';
import { StationPicker } from '../station-picker/station-picker';

interface FuelLoadFormValue {
  cardNumber: string;
  fuelStationId: string;
  loadDate: string;
  amount: number | null;
  pricePerLiter: number | null;
}

const DEFAULT_ERROR = 'No se pudo guardar la carga. Intenta de nuevo.';
const MAX_AMOUNT = 9_999_999_999.99;
const MAX_PRICE_PER_LITER = 999_999.999;
const MAX_CARD_LENGTH = 50;

function todayInMexico(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date());
}

function emptyValue(): FuelLoadFormValue {
  return {
    cardNumber: '',
    fuelStationId: '',
    loadDate: todayInMexico(),
    amount: null,
    pricePerLiter: null,
  };
}

@Component({
  imports: [ApiErrorNotice, FormField, FormFieldWrapper, FuelLoadResult, PageHeader, StationPicker],
  selector: 'app-fuel-load-capture',
  styleUrl: './fuel-load-capture.scss',
  templateUrl: './fuel-load-capture.html',
})
export class FuelLoadCapture {
  private readonly service = inject(FuelLoadsService);

  protected readonly today = todayInMexico();
  protected readonly pickedStation = signal<FuelStation | null>(null);
  protected readonly result = signal<FuelLoad | null>(null);
  protected readonly saveError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});

  private readonly value = signal<FuelLoadFormValue>(emptyValue());

  protected readonly form = form(this.value, (path) => {
    required(path.cardNumber, { message: 'La tarjeta es obligatoria.' });
    maxLength(path.cardNumber, MAX_CARD_LENGTH, {
      message: `Máximo ${MAX_CARD_LENGTH} caracteres.`,
    });
    required(path.fuelStationId, { message: 'Selecciona una estación.' });
    required(path.loadDate, { message: 'La fecha es obligatoria.' });
    validate(path.loadDate, ({ value }) => {
      const date = value();
      return date !== '' && date > this.today
        ? { kind: 'futureDate', message: 'La fecha no puede ser futura.' }
        : undefined;
    });
    required(path.amount, { message: 'El importe es obligatorio.' });
    min(path.amount, 0.01, { message: 'El importe debe ser mayor a cero.' });
    max(path.amount, MAX_AMOUNT, { message: 'El importe excede el máximo permitido.' });
    required(path.pricePerLiter, { message: 'El precio por litro es obligatorio.' });
    min(path.pricePerLiter, 0.001, { message: 'El precio debe ser mayor a cero.' });
    max(path.pricePerLiter, MAX_PRICE_PER_LITER, {
      message: 'El precio excede el máximo permitido.',
    });
  });

  protected onPickStation(station: FuelStation): void {
    this.pickedStation.set(station);
    this.value.update((value) => ({ ...value, fuelStationId: station.id }));
    this.serverErrors.set({});
  }

  protected clearStation(): void {
    this.pickedStation.set(null);
    this.value.update((value) => ({ ...value, fuelStationId: '' }));
  }

  protected errorsFor(field: string): string[] {
    return this.serverErrors()[field] ?? [];
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.saveError.set(null);
    this.serverErrors.set({});
    this.form.fuelStationId().markAsTouched();

    await submit(this.form, async () => {
      try {
        const load = await firstValueFrom(this.service.create(this.buildRequest()));
        this.result.set(load);
      } catch (error) {
        const failure = toSaveError(
          error,
          ['cardNumber', 'fuelStationId', 'loadDate', 'amount', 'pricePerLiter'],
          DEFAULT_ERROR,
        );
        this.serverErrors.set(failure.fieldErrors);
        this.saveError.set(failure.message);
      }
      return undefined;
    });
  }

  protected reset(): void {
    this.result.set(null);
    this.saveError.set(null);
    this.serverErrors.set({});
    this.form().reset({ ...emptyValue(), fuelStationId: this.pickedStation()?.id ?? '' });
  }

  private buildRequest(): CaptureFuelLoadRequest {
    const value = this.value();
    return {
      cardNumber: value.cardNumber.trim(),
      fuelStationId: value.fuelStationId,
      loadDate: value.loadDate,
      amount: value.amount ?? 0,
      pricePerLiter: value.pricePerLiter ?? 0,
    };
  }
}
