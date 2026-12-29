import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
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
import { firstValueFrom, switchMap, timer } from 'rxjs';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { FuelStation } from '../../stations-and-prices/stations/station.model';
import { TripsService } from '../../trips/trips.service';
import { vehicleLabel } from '../../vehicles/vehicle.model';
import { VehiclesService } from '../../vehicles/vehicles.service';
import { AttachTicket } from '../attach-ticket/attach-ticket';
import { CaptureFuelLoadRequest, FuelLoad } from '../fuel-load.model';
import { FuelLoadResult } from '../fuel-load-result/fuel-load-result';
import { FuelLoadsService } from '../fuel-loads.service';
import { OptionsNotice } from '../../../shared/ui/options-notice/options-notice';
import { StationPicker } from '../station-picker/station-picker';

export type CaptureBy = 'vehicle' | 'card';
export type QuantityBy = 'liters' | 'amount';

interface FuelLoadFormValue {
  captureBy: CaptureBy;
  vehicleId: string;
  cardNumber: string;
  fuelStationId: string;
  loadDate: string;
  loadTime: string;
  quantityBy: QuantityBy;
  liters: number | null;
  amount: number | null;
  pricePerLiter: number | null;
  odometer: number | null;
  routeKm: number | null;
  ticketUuid: string;
  ticketAmount: number | null;
  faceMatch: boolean;
  gpsOnStation: boolean;
  odometerPhoto: boolean;
}

const DEFAULT_ERROR = 'No se pudo guardar la carga. Intenta de nuevo.';
const PREVIEW_ERROR = 'No se pudo calcular el resultado. Intenta de nuevo.';
const SERVER_FIELDS = [
  'cardNumber',
  'vehicleId',
  'fuelStationId',
  'loadDate',
  'loadTime',
  'liters',
  'amount',
  'pricePerLiter',
  'odometer',
  'routeKm',
  'ticketUuid',
  'ticketAmount',
] as const;
const MAX_AMOUNT = 9_999_999_999.99;
const MAX_LITERS = 9_999_999.99;
const MAX_PRICE_PER_LITER = 999_999.999;
const MAX_ODOMETER = 99_999_999;
const MAX_ROUTE_KM = 99_999.99;
const MAX_CARD_LENGTH = 50;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VEHICLE_OPTIONS_LIMIT = 100;
export const PREVIEW_DEBOUNCE_MS = 400;

function mexicoParts(): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (type: string): string => parts.find((part) => part.type === type)?.value ?? '';
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    time: `${get('hour')}:${get('minute')}`,
  };
}

function emptyValue(): FuelLoadFormValue {
  const now = mexicoParts();
  return {
    captureBy: 'vehicle',
    vehicleId: '',
    cardNumber: '',
    fuelStationId: '',
    loadDate: now.date,
    loadTime: now.time,
    quantityBy: 'liters',
    liters: null,
    amount: null,
    pricePerLiter: null,
    odometer: null,
    routeKm: null,
    ticketUuid: '',
    ticketAmount: null,
    faceMatch: true,
    gpsOnStation: true,
    odometerPhoto: true,
  };
}

@Component({
  imports: [
    ApiErrorNotice,
    AttachTicket,
    FormField,
    FormFieldWrapper,
    FuelLoadResult,
    OptionsNotice,
    PageHeader,
    StationPicker,
  ],
  selector: 'app-fuel-load-capture',
  styleUrl: './fuel-load-capture.scss',
  templateUrl: './fuel-load-capture.html',
})
export class FuelLoadCapture {
  protected readonly vehicleLabel = vehicleLabel;
  private readonly service = inject(FuelLoadsService);
  private readonly vehiclesService = inject(VehiclesService);
  private readonly tripsService = inject(TripsService);
  private readonly selectedCompany = inject(SelectedCompanyService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly today = mexicoParts().date;
  protected readonly pickedStation = signal<FuelStation | null>(null);
  protected readonly result = signal<FuelLoad | null>(null);
  protected readonly ticketTarget = signal<FuelLoad | null>(null);
  protected readonly saveError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});

  private readonly value = signal<FuelLoadFormValue>(emptyValue());

  protected readonly form = form(this.value, (path) => {
    validate(path.vehicleId, ({ value, valueOf }) =>
      valueOf(path.captureBy) === 'vehicle' && value() === ''
        ? { kind: 'required', message: 'Selecciona un vehículo.' }
        : undefined,
    );
    validate(path.cardNumber, ({ value, valueOf }) => {
      if (valueOf(path.captureBy) !== 'card') {
        return undefined;
      }
      if (value().trim() === '') {
        return { kind: 'required', message: 'La tarjeta es obligatoria.' };
      }
      return value().length > MAX_CARD_LENGTH
        ? { kind: 'maxLength', message: `Máximo ${MAX_CARD_LENGTH} caracteres.` }
        : undefined;
    });
    required(path.fuelStationId, { message: 'Selecciona una estación.' });
    required(path.loadDate, { message: 'La fecha es obligatoria.' });
    validate(path.loadDate, ({ value }) =>
      value() !== '' && value() > this.today
        ? { kind: 'futureDate', message: 'La fecha no puede ser futura.' }
        : undefined,
    );
    required(path.loadTime, { message: 'La hora es obligatoria.' });
    validate(path.loadTime, ({ value, valueOf }) =>
      valueOf(path.loadDate) === mexicoParts().date && value() > mexicoParts().time
        ? { kind: 'futureTime', message: 'La hora no puede ser futura.' }
        : undefined,
    );
    validate(path.liters, ({ value, valueOf }) => {
      if (valueOf(path.quantityBy) !== 'liters') {
        return undefined;
      }
      const liters = value();
      if (liters === null) {
        return { kind: 'required', message: 'Los litros son obligatorios.' };
      }
      if (liters < 0.01) {
        return { kind: 'min', message: 'Los litros deben ser mayores a cero.' };
      }
      return liters > MAX_LITERS
        ? { kind: 'max', message: 'Los litros exceden el máximo permitido.' }
        : undefined;
    });
    validate(path.amount, ({ value, valueOf }) => {
      if (valueOf(path.quantityBy) !== 'amount') {
        return undefined;
      }
      const amount = value();
      if (amount === null) {
        return { kind: 'required', message: 'El importe es obligatorio.' };
      }
      if (amount < 0.01) {
        return { kind: 'min', message: 'El importe debe ser mayor a cero.' };
      }
      return amount > MAX_AMOUNT
        ? { kind: 'max', message: 'El importe excede el máximo permitido.' }
        : undefined;
    });
    required(path.pricePerLiter, { message: 'El precio por litro es obligatorio.' });
    min(path.pricePerLiter, 0.001, { message: 'El precio debe ser mayor a cero.' });
    max(path.pricePerLiter, MAX_PRICE_PER_LITER, {
      message: 'El precio excede el máximo permitido.',
    });
    required(path.odometer, { message: 'El odómetro es obligatorio.' });
    min(path.odometer, 1, { message: 'El odómetro debe ser mayor a cero.' });
    max(path.odometer, MAX_ODOMETER, { message: 'El odómetro excede el máximo permitido.' });
    validate(path.odometer, ({ value }) =>
      value() !== null && !Number.isInteger(value())
        ? { kind: 'integer', message: 'El odómetro debe ser un número entero.' }
        : undefined,
    );
    min(path.routeKm, 0, { message: 'Los km de ruta no pueden ser negativos.' });
    max(path.routeKm, MAX_ROUTE_KM, { message: 'Los km de ruta exceden el máximo permitido.' });
    validate(path.ticketUuid, ({ value }) =>
      value().trim() !== '' && !UUID_PATTERN.test(value().trim())
        ? { kind: 'uuid', message: 'El UUID del CFDI no tiene un formato válido.' }
        : undefined,
    );
    min(path.ticketAmount, 0, { message: 'El monto del CFDI no puede ser negativo.' });
    max(path.ticketAmount, MAX_AMOUNT, { message: 'El monto excede el máximo permitido.' });
  });

  protected readonly vehicles = rxResource({
    params: () => ({ companyId: this.selectedCompany.companyId() }),
    stream: () => this.vehiclesService.list({ page: 1, pageSize: VEHICLE_OPTIONS_LIMIT }),
  });
  protected readonly vehicleOptions = computed(() =>
    this.vehicles.hasValue() ? this.vehicles.value().items.filter((v) => v.active) : [],
  );
  protected readonly vehiclesFailed = computed(() => this.vehicles.error() !== undefined);

  /** Planned km of the route assigned to the chosen vehicle that day; it pre-fills the day's route km. */
  private readonly assignedRoute = rxResource({
    params: () => {
      const { captureBy, vehicleId, loadDate } = this.value();
      return captureBy === 'vehicle' && vehicleId !== '' && loadDate !== ''
        ? { companyId: this.selectedCompany.companyId(), vehicleId, loadDate }
        : undefined;
    },
    stream: ({ params }) =>
      this.tripsService.list({
        vehicleId: params.vehicleId,
        from: params.loadDate,
        to: params.loadDate,
        page: 1,
        pageSize: 1,
      }),
  });
  protected readonly assignedKm = computed<number | null>(() =>
    this.assignedRoute.hasValue() ? (this.assignedRoute.value().items[0]?.plannedKm ?? null) : null,
  );

  /** The request the form would send, or undefined while the form is not valid enough. */
  private readonly previewRequest = computed<CaptureFuelLoadRequest | undefined>(() =>
    this.form().valid() && this.pickedStation() !== null ? this.buildRequest() : undefined,
  );

  protected readonly preview = rxResource({
    params: () => this.previewRequest(),
    stream: ({ params }) =>
      timer(PREVIEW_DEBOUNCE_MS).pipe(switchMap(() => this.service.preview(params))),
  });
  protected readonly previewLoad = computed(() =>
    this.preview.hasValue() ? this.preview.value() : undefined,
  );

  private readonly previewFailure = computed(() => {
    const error = this.preview.error();
    if (error === undefined) {
      return null;
    }
    const http =
      error instanceof HttpErrorResponse
        ? error
        : error instanceof Error && error.cause instanceof HttpErrorResponse
          ? error.cause
          : error;
    return toSaveError(http, SERVER_FIELDS, PREVIEW_ERROR);
  });
  protected readonly previewMessage = computed(() => this.previewFailure()?.message ?? null);

  private readonly prefillRouteKm = effect(() => {
    const km = this.assignedKm();
    untracked(() => {
      if (!this.form.routeKm().dirty()) {
        this.value.update((value) => ({ ...value, routeKm: km }));
      }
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
    return this.serverErrors()[field] ?? this.previewFailure()?.fieldErrors[field] ?? [];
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
        this.showTop();
      } catch (error) {
        const failure = toSaveError(error, SERVER_FIELDS, DEFAULT_ERROR);
        this.serverErrors.set(failure.fieldErrors);
        this.saveError.set(failure.message);
      }
      return undefined;
    });
    this.focusFirstError();
  }

  /** The saved result replaces the form, but the scroll stays where the save button was. */
  private showTop(): void {
    afterNextRender(() => this.host.nativeElement.scrollIntoView?.({ block: 'start' }), {
      injector: this.injector,
    });
  }

  /** The field with the problem can be far above the button that was pressed. */
  private focusFirstError(): void {
    afterNextRender(
      () => {
        // Without a station there is no field marked invalid yet: its search box stands for it.
        this.host.nativeElement
          .querySelector<HTMLElement>('[aria-invalid="true"], #station-picker-search')
          ?.focus();
      },
      { injector: this.injector },
    );
  }

  protected onTicketAttached(updated: FuelLoad): void {
    this.result.set(updated);
    this.ticketTarget.set(null);
  }

  protected reset(): void {
    this.result.set(null);
    this.saveError.set(null);
    this.serverErrors.set({});
    this.form().reset({ ...emptyValue(), fuelStationId: this.pickedStation()?.id ?? '' });
  }

  /** Sends only the chosen alternative of each pair (vehicle/card, liters/amount); the API computes the rest. */
  private buildRequest(): CaptureFuelLoadRequest {
    const value = this.value();
    const uuid = value.ticketUuid.trim();
    return {
      ...(value.captureBy === 'vehicle'
        ? { vehicleId: value.vehicleId }
        : { cardNumber: value.cardNumber.trim() }),
      fuelStationId: value.fuelStationId,
      loadDate: value.loadDate,
      loadTime: value.loadTime,
      ...(value.quantityBy === 'liters'
        ? { liters: value.liters ?? 0 }
        : { amount: value.amount ?? 0 }),
      pricePerLiter: value.pricePerLiter ?? 0,
      odometer: value.odometer ?? 0,
      ...(value.routeKm === null ? {} : { routeKm: value.routeKm }),
      ...(uuid === '' ? {} : { ticketUuid: uuid }),
      ...(uuid === '' || value.ticketAmount === null ? {} : { ticketAmount: value.ticketAmount }),
      faceMatch: value.faceMatch,
      gpsOnStation: value.gpsOnStation,
      odometerPhoto: value.odometerPhoto,
    };
  }
}
