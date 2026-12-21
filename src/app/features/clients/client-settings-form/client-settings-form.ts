import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  FormField,
  SchemaPath,
  form,
  max,
  min,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { ApiValidationProblem } from '../../../shared/api-error-notice/api-validation-problem';
import {
  AUTHORIZATION_MODE_LABELS,
  AuthorizationMode,
  ClientSettings,
} from '../../../shared/models/client-settings.model';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { ClientsService } from '../clients.service';

interface ClientSettingsFormValue {
  performanceTolerancePercent: number | null;
  priceTolerancePercent: number | null;
  defaultKmPerDay: number | null;
  splittingWindowHours: number | null;
  restrictedHoursStart: number | null;
  restrictedHoursEnd: number | null;
  capMarginPercent: number | null;
  defaultDistanceKm: number | null;
  ticketDeadlineDays: number | null;
  ticketAmountTolerancePercent: number | null;
  identityMode: AuthorizationMode;
  amountCapMode: AuthorizationMode;
  gpsMode: AuthorizationMode;
  odometerPhotoMode: AuthorizationMode;
  allowTollRoads: boolean;
  fixedPricePerLiter: number | null;
  deviationMarginPercent: number | null;
}

interface LastUpdate {
  updatedAt: string | null;
  updatedBy: string | null;
}

const EMPTY_VALUE: ClientSettingsFormValue = {
  performanceTolerancePercent: null,
  priceTolerancePercent: null,
  defaultKmPerDay: null,
  splittingWindowHours: null,
  restrictedHoursStart: null,
  restrictedHoursEnd: null,
  capMarginPercent: null,
  defaultDistanceKm: null,
  ticketDeadlineDays: null,
  ticketAmountTolerancePercent: null,
  identityMode: 'Blocking',
  amountCapMode: 'Blocking',
  gpsMode: 'Informative',
  odometerPhotoMode: 'Informative',
  allowTollRoads: true,
  fixedPricePerLiter: null,
  deviationMarginPercent: null,
};
const DEFAULT_ERROR = 'No se pudieron guardar los parámetros. Intenta de nuevo.';
const LIST_URL = '/clients';
const MAX_KM_PER_DAY = 999_999.99;
const MAX_DISTANCE_KM = 9999.99;
const MAX_WINDOW_HOURS = 168;
const MAX_TICKET_DEADLINE_DAYS = 90;
const MAX_HOUR_OF_DAY = 23;

/** The hour of a day: required, a whole number from 0 to 23. */
function hourOfDay(field: SchemaPath<number | null>, requiredMessage: string): void {
  required(field, { message: requiredMessage });
  min(field, 0, { message: 'La hora debe estar entre 0 y 23.' });
  max(field, MAX_HOUR_OF_DAY, { message: 'La hora debe estar entre 0 y 23.' });
  validate(field, ({ value }) => {
    const hour = value();
    return hour !== null && !Number.isInteger(hour)
      ? { kind: 'integer', message: 'La hora debe ser un número entero.' }
      : undefined;
  });
}

@Component({
  imports: [ApiErrorNotice, DatePipe, FormField, FormFieldWrapper, PageHeader, RouterLink],
  selector: 'app-client-settings-form',
  styleUrl: './client-settings-form.scss',
  templateUrl: './client-settings-form.html',
})
export class ClientSettingsForm {
  private readonly service = inject(ClientsService);
  private readonly clientId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
  private readonly selectedCompany = inject(SelectedCompanyService);

  // The periods screen works on the selected company, so it is linked only when it is this client.
  protected readonly periodsLinkVisible = computed(
    () => this.selectedCompany.companyId() === this.clientId,
  );

  protected readonly listUrl = LIST_URL;
  protected readonly settings = rxResource({
    stream: () => this.service.getSettings(this.clientId),
  });
  protected readonly failed = computed(() => this.settings.error() !== undefined);
  protected readonly title = computed(() => {
    const settings = this.settings.hasValue() ? this.settings.value() : null;
    return settings ? `Parámetros de ${settings.clientName}` : 'Parámetros del cliente';
  });
  protected readonly modeOptions = Object.entries(AUTHORIZATION_MODE_LABELS) as [
    AuthorizationMode,
    string,
  ][];
  protected readonly saveError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});
  protected readonly lastUpdate = signal<LastUpdate | null>(null);

  private readonly saved = signal(false);
  private readonly lastApplied = signal<ClientSettingsFormValue | null>(null);
  private readonly value = signal<ClientSettingsFormValue>({ ...EMPTY_VALUE });

  protected readonly savedVisible = computed(() => {
    const last = this.lastApplied();
    if (last === null) {
      return false;
    }
    const value = this.value();
    return (
      this.saved() &&
      value.performanceTolerancePercent === last.performanceTolerancePercent &&
      value.priceTolerancePercent === last.priceTolerancePercent &&
      value.defaultKmPerDay === last.defaultKmPerDay &&
      value.splittingWindowHours === last.splittingWindowHours &&
      value.restrictedHoursStart === last.restrictedHoursStart &&
      value.restrictedHoursEnd === last.restrictedHoursEnd &&
      value.capMarginPercent === last.capMarginPercent &&
      value.defaultDistanceKm === last.defaultDistanceKm &&
      value.ticketDeadlineDays === last.ticketDeadlineDays &&
      value.ticketAmountTolerancePercent === last.ticketAmountTolerancePercent &&
      value.identityMode === last.identityMode &&
      value.amountCapMode === last.amountCapMode &&
      value.gpsMode === last.gpsMode &&
      value.odometerPhotoMode === last.odometerPhotoMode &&
      value.allowTollRoads === last.allowTollRoads &&
      value.fixedPricePerLiter === last.fixedPricePerLiter &&
      value.deviationMarginPercent === last.deviationMarginPercent
    );
  });

  protected readonly form = form(this.value, (path) => {
    required(path.performanceTolerancePercent, {
      message: 'Captura la tolerancia de rendimiento.',
    });
    min(path.performanceTolerancePercent, 0, {
      message: 'La tolerancia de rendimiento debe estar entre 0 y 100.',
    });
    max(path.performanceTolerancePercent, 100, {
      message: 'La tolerancia de rendimiento debe estar entre 0 y 100.',
    });
    required(path.priceTolerancePercent, { message: 'Captura la tolerancia de precio.' });
    min(path.priceTolerancePercent, 0, {
      message: 'La tolerancia de precio debe estar entre 0 y 100.',
    });
    max(path.priceTolerancePercent, 100, {
      message: 'La tolerancia de precio debe estar entre 0 y 100.',
    });
    required(path.defaultKmPerDay, { message: 'Captura los km por día por defecto.' });
    max(path.defaultKmPerDay, MAX_KM_PER_DAY, {
      message: 'Los km por día por defecto no pueden ser mayores que 999,999.99.',
    });
    validate(path.defaultKmPerDay, ({ value }) => {
      const kmPerDay = value();
      return kmPerDay !== null && kmPerDay <= 0
        ? {
            kind: 'positive',
            message: 'Los km por día por defecto deben ser mayores que cero.',
          }
        : undefined;
    });
    required(path.splittingWindowHours, { message: 'Captura la ventana de fraccionamiento.' });
    max(path.splittingWindowHours, MAX_WINDOW_HOURS, {
      message: 'La ventana de fraccionamiento no puede ser mayor que 168 horas.',
    });
    validate(path.splittingWindowHours, ({ value }) => {
      const hours = value();
      return hours !== null && hours <= 0
        ? {
            kind: 'positive',
            message: 'La ventana de fraccionamiento debe ser mayor que cero.',
          }
        : undefined;
    });
    hourOfDay(path.restrictedHoursStart, 'Captura el inicio del horario restringido.');
    hourOfDay(path.restrictedHoursEnd, 'Captura el fin del horario restringido.');
    required(path.capMarginPercent, { message: 'Captura el margen del monto tope.' });
    min(path.capMarginPercent, 0, {
      message: 'El margen del monto tope debe estar entre 0 y 100.',
    });
    max(path.capMarginPercent, 100, {
      message: 'El margen del monto tope debe estar entre 0 y 100.',
    });
    required(path.defaultDistanceKm, { message: 'Captura la distancia por defecto.' });
    max(path.defaultDistanceKm, MAX_DISTANCE_KM, {
      message: 'La distancia por defecto no puede ser mayor que 9,999.99 km.',
    });
    validate(path.defaultDistanceKm, ({ value }) => {
      const distance = value();
      return distance !== null && distance <= 0
        ? { kind: 'positive', message: 'La distancia por defecto debe ser mayor que cero.' }
        : undefined;
    });
    required(path.ticketDeadlineDays, { message: 'Captura el plazo de comprobación.' });
    min(path.ticketDeadlineDays, 1, {
      message: 'El plazo de comprobación debe estar entre 1 y 90 días.',
    });
    max(path.ticketDeadlineDays, MAX_TICKET_DEADLINE_DAYS, {
      message: 'El plazo de comprobación debe estar entre 1 y 90 días.',
    });
    validate(path.ticketDeadlineDays, ({ value }) => {
      const days = value();
      return days !== null && !Number.isInteger(days)
        ? { kind: 'integer', message: 'El plazo de comprobación debe ser un número entero.' }
        : undefined;
    });
    required(path.ticketAmountTolerancePercent, {
      message: 'Captura la tolerancia del monto del ticket.',
    });
    min(path.ticketAmountTolerancePercent, 0, {
      message: 'La tolerancia del monto del ticket debe estar entre 0 y 100.',
    });
    max(path.ticketAmountTolerancePercent, 100, {
      message: 'La tolerancia del monto del ticket debe estar entre 0 y 100.',
    });
    validate(path.fixedPricePerLiter, ({ value }) => {
      const price = value();
      return price !== null && price <= 0
        ? { kind: 'positive', message: 'El precio fijo del litro debe ser mayor que cero.' }
        : undefined;
    });
    required(path.deviationMarginPercent, { message: 'Captura el margen de desviación.' });
    min(path.deviationMarginPercent, 0, {
      message: 'El margen de desviación debe estar entre 0 y 100.',
    });
    max(path.deviationMarginPercent, 100, {
      message: 'El margen de desviación debe estar entre 0 y 100.',
    });
  });

  constructor() {
    effect(() => {
      if (this.settings.hasValue()) {
        this.applySettings(this.settings.value());
      }
    });
  }

  protected errorsFor(field: string): string[] {
    return this.serverErrors()[field] ?? [];
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.saveError.set(null);
    this.serverErrors.set({});
    this.saved.set(false);
    await submit(this.form, async () => {
      try {
        const updated = await firstValueFrom(
          this.service.updateSettings(this.clientId, { ...this.value() }),
        );
        this.applySettings(updated);
        this.saved.set(true);
      } catch (error) {
        this.showSaveError(error);
      }
      return undefined;
    });
  }

  private applySettings(settings: ClientSettings): void {
    const applied: ClientSettingsFormValue = {
      performanceTolerancePercent: settings.performanceTolerancePercent,
      priceTolerancePercent: settings.priceTolerancePercent,
      defaultKmPerDay: settings.defaultKmPerDay,
      splittingWindowHours: settings.splittingWindowHours,
      restrictedHoursStart: settings.restrictedHoursStart,
      restrictedHoursEnd: settings.restrictedHoursEnd,
      capMarginPercent: settings.capMarginPercent,
      defaultDistanceKm: settings.defaultDistanceKm,
      ticketDeadlineDays: settings.ticketDeadlineDays,
      ticketAmountTolerancePercent: settings.ticketAmountTolerancePercent,
      identityMode: settings.identityMode,
      amountCapMode: settings.amountCapMode,
      gpsMode: settings.gpsMode,
      odometerPhotoMode: settings.odometerPhotoMode,
      allowTollRoads: settings.allowTollRoads,
      fixedPricePerLiter: settings.fixedPricePerLiter,
      deviationMarginPercent: settings.deviationMarginPercent,
    };
    this.value.set({ ...applied });
    this.lastApplied.set(applied);
    this.lastUpdate.set({ updatedAt: settings.updatedAt, updatedBy: settings.updatedBy });
  }

  private showSaveError(error: unknown): void {
    if (!(error instanceof HttpErrorResponse)) {
      this.saveError.set(DEFAULT_ERROR);
      return;
    }
    const problem = (error.error ?? {}) as ApiValidationProblem;
    const fieldErrors = error.status === 400 ? (problem.errors ?? {}) : {};
    const visible = Object.keys(this.value());
    const unmapped = Object.entries(fieldErrors)
      .filter(([key]) => !visible.includes(key))
      .flatMap(([, messages]) => messages);
    this.serverErrors.set(
      Object.fromEntries(Object.entries(fieldErrors).filter(([key]) => visible.includes(key))),
    );
    const generic = problem.detail ?? (unmapped.length > 0 ? unmapped.join(' ') : null);
    const hasFieldErrors = Object.keys(this.serverErrors()).length > 0;
    this.saveError.set(generic ?? (hasFieldErrors ? null : DEFAULT_ERROR));
  }
}
