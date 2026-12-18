import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  FormField,
  form,
  max,
  maxLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { LocationDialog } from '../../locations/location-dialog/location-dialog';
import { LOCATION_FIELDS, Location, SaveLocationRequest } from '../../locations/location.model';
import { LocationsService } from '../../locations/locations.service';
import { VehiclesService } from '../../vehicles/vehicles.service';
import { FleetRoute, RoutePreview, RouteStopRequest, SaveRouteRequest } from '../route.model';
import { RoutesService } from '../routes.service';

interface RouteFormValue {
  name: string;
  originId: string;
  destinationId: string;
  distanceKm: number | null;
  estimatedMinutes: number | null;
  calculate: boolean;
}

interface LocationOption {
  id: string;
  name: string;
}

interface StopRow extends RouteStopRequest {
  /** Stable identity so reordering keeps each control with its stop. */
  key: number;
}

type LocationTarget = 'originId' | 'destinationId';

const EMPTY_VALUE: RouteFormValue = {
  name: '',
  originId: '',
  destinationId: '',
  distanceKm: null,
  estimatedMinutes: null,
  calculate: true,
};
const DEFAULT_ERROR = 'No se pudo guardar la ruta. Intenta de nuevo.';
const MISSING_PLACE_MESSAGE = 'Elige el origen, el destino y cada parada.';
const PREVIEW_ERROR = 'No se pudo calcular la ruta. Intenta de nuevo.';
const LOCATION_DEFAULT_ERROR = 'No se pudo guardar la ubicación. Intenta de nuevo.';
const LIST_URL = '/routes';
const FIELDS = [
  'name',
  'originId',
  'destinationId',
  'distanceKm',
  'estimatedMinutes',
  'stops',
  'calculate',
  'legTolls',
];
const MAX_NAME_LENGTH = 100;
const MAX_DISTANCE_KM = 99_999.99;
const PAGE_SIZE = 100;

function toFormValue(route: FleetRoute): RouteFormValue {
  return {
    name: route.name,
    originId: route.originId,
    destinationId: route.destinationId,
    distanceKm: route.distanceKm,
    estimatedMinutes: route.estimatedMinutes,
    calculate: route.distanceSource === 'Provider',
  };
}

@Component({
  imports: [
    ApiErrorNotice,
    CurrencyPipe,
    DecimalPipe,
    FormField,
    FormFieldWrapper,
    LocationDialog,
    PageHeader,
    RouterLink,
  ],
  selector: 'app-route-form',
  styleUrl: './route-form.scss',
  templateUrl: './route-form.html',
})
export class RouteForm {
  private readonly service = inject(RoutesService);
  private readonly locationsService = inject(LocationsService);
  private readonly vehiclesService = inject(VehiclesService);
  private readonly router = inject(Router);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');

  protected readonly isEdit = this.id !== null;
  protected readonly listUrl = LIST_URL;

  protected readonly existing = rxResource({
    params: () => this.id ?? undefined,
    stream: ({ params }) => this.service.get(params),
  });

  private readonly existingRoute = computed(() =>
    this.existing.hasValue() ? this.existing.value() : null,
  );
  protected readonly locations = rxResource({
    stream: () => this.locationsService.list({ activeOnly: true, page: 1, pageSize: PAGE_SIZE }),
  });
  protected readonly vehicles = rxResource({
    stream: () => this.vehiclesService.list({ page: 1, pageSize: PAGE_SIZE }),
  });
  protected readonly vehicleOptions = computed(() =>
    this.vehicles.hasValue() ? this.vehicles.value().items.filter((v) => v.active) : [],
  );
  protected readonly loadFailed = computed(
    () => this.existing.error() !== undefined || this.locations.error() !== undefined,
  );
  protected readonly loading = computed(
    () => this.locations.isLoading() || (this.isEdit && this.existing.isLoading()),
  );

  // Locations created inline; the active catalog is read once.
  private readonly createdLocations = signal<LocationOption[]>([]);
  protected readonly options = computed<LocationOption[]>(() => {
    const loaded: LocationOption[] = this.locations.hasValue()
      ? this.locations.value().items.map((l) => ({ id: l.id, name: l.name }))
      : [];
    const route = this.existingRoute();
    const saved: LocationOption[] = route
      ? [
          { id: route.originId, name: route.originName },
          { id: route.destinationId, name: route.destinationName },
          ...route.stops.map((s) => ({ id: s.locationId, name: s.locationName })),
        ]
      : [];
    const all = [...loaded, ...this.createdLocations(), ...saved];
    return all.filter((option, index) => all.findIndex((o) => o.id === option.id) === index);
  });

  private nextKey = 0;
  protected readonly stops = linkedSignal<FleetRoute | null, StopRow[]>({
    source: this.existingRoute,
    computation: (route) =>
      (route?.stops ?? []).map((s) => ({
        key: this.nextKey++,
        locationId: s.locationId,
        overnight: s.overnight,
      })),
  });

  protected readonly dialogTarget = signal<LocationTarget | null>(null);
  protected readonly savingLocation = signal(false);
  protected readonly locationError = signal<string | null>(null);
  protected readonly locationFieldErrors = signal<Record<string, string[]>>({});
  protected readonly saveError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});

  private readonly value = linkedSignal<FleetRoute | null, RouteFormValue>({
    source: this.existingRoute,
    computation: (route) => (route ? toFormValue(route) : { ...EMPTY_VALUE }),
  });

  protected readonly form = form(this.value, (path) => {
    maxLength(path.name, MAX_NAME_LENGTH, { message: 'Máximo 100 caracteres.' });
    required(path.originId);
    required(path.destinationId);
    required(path.distanceKm, { when: ({ valueOf }) => !valueOf(path.calculate) });
    validate(path.estimatedMinutes, ({ value }) => {
      const minutes = value();
      return minutes !== null && (!Number.isInteger(minutes) || minutes <= 0)
        ? { kind: 'positive', message: 'Debe ser un número entero mayor a 0.' }
        : undefined;
    });
    validate(path.distanceKm, ({ value }) => {
      const distance = value();
      return distance !== null && distance <= 0
        ? { kind: 'positive', message: 'Debe ser mayor a 0.' }
        : undefined;
    });
    max(path.distanceKm, MAX_DISTANCE_KM, { message: 'Máximo 99,999.99 km.' });
  });

  /** Changing any place invalidates the calculation and the captured tolls. */
  private readonly pathKey = computed(() =>
    [
      this.value().originId,
      ...this.stops().map((s) => s.locationId),
      this.value().destinationId,
    ].join('|'),
  );
  protected readonly vehicleId = signal('');
  protected readonly preview = linkedSignal<string, RoutePreview | null>({
    source: () => `${this.pathKey()}|${this.vehicleId()}`,
    computation: () => null,
  });
  protected readonly legTolls = linkedSignal<string, (number | null)[]>({
    source: this.pathKey,
    computation: () => [],
  });
  protected readonly previewing = signal(false);

  protected errorsFor(field: string): string[] {
    return this.serverErrors()[field] ?? [];
  }

  protected addStop(): void {
    this.stops.update((list) => [
      ...list,
      { key: this.nextKey++, locationId: '', overnight: false },
    ]);
  }

  protected updateStop(key: number, change: Partial<RouteStopRequest>): void {
    this.stops.update((list) => list.map((s) => (s.key === key ? { ...s, ...change } : s)));
  }

  protected removeStop(key: number): void {
    this.stops.update((list) => list.filter((s) => s.key !== key));
  }

  protected moveStop(index: number, offset: -1 | 1): void {
    this.stops.update((list) => {
      const next = [...list];
      [next[index], next[index + offset]] = [next[index + offset], next[index]];
      return next;
    });
  }

  protected setLegToll(index: number, text: string): void {
    const amount = text.trim() === '' ? null : Number(text);
    this.legTolls.update((tolls) => {
      const next = Array.from(
        { length: Math.max(tolls.length, index + 1) },
        (_, i) => tolls[i] ?? null,
      );
      next[index] = amount;
      return next;
    });
  }

  protected calculate(): void {
    const value = this.value();
    if (this.previewing()) {
      return;
    }
    this.previewing.set(true);
    this.saveError.set(null);
    this.serverErrors.set({});
    if (!this.hasEveryPlace()) {
      this.previewing.set(false);
      return;
    }
    this.service
      .preview({
        originId: value.originId,
        destinationId: value.destinationId,
        stops: this.stopRequests(),
        vehicleId: this.vehicleId() || null,
      })
      .subscribe({
        next: (preview) => {
          this.previewing.set(false);
          this.preview.set(preview);
        },
        error: (error: unknown) => {
          this.previewing.set(false);
          this.showSaveError(error, PREVIEW_ERROR);
        },
      });
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.saveError.set(null);
    this.serverErrors.set({});
    await submit(this.form, async () => {
      if (!this.hasEveryPlace()) {
        return undefined;
      }
      try {
        await firstValueFrom(this.save());
        await this.router.navigateByUrl(LIST_URL);
      } catch (error) {
        this.showSaveError(error, DEFAULT_ERROR);
      }
      return undefined;
    });
  }

  protected openLocationDialog(target: LocationTarget): void {
    this.locationError.set(null);
    this.locationFieldErrors.set({});
    this.dialogTarget.set(target);
  }

  protected closeLocationDialog(): void {
    if (!this.savingLocation()) {
      this.dialogTarget.set(null);
    }
  }

  protected createLocation(request: SaveLocationRequest): void {
    const target = this.dialogTarget();
    if (target === null || this.savingLocation()) {
      return;
    }
    this.savingLocation.set(true);
    this.locationError.set(null);
    this.locationFieldErrors.set({});
    this.locationsService.create(request).subscribe({
      next: (location: Location) => {
        this.savingLocation.set(false);
        this.createdLocations.update((list) => [...list, { id: location.id, name: location.name }]);
        this.value.update((current) => ({ ...current, [target]: location.id }));
        this.dialogTarget.set(null);
      },
      error: (error: unknown) => {
        this.savingLocation.set(false);
        const result = toSaveError(error, LOCATION_FIELDS, LOCATION_DEFAULT_ERROR);
        this.locationFieldErrors.set(result.fieldErrors);
        this.locationError.set(result.message);
      },
    });
  }

  /** An unchosen select would reach the API as an empty id. */
  private hasEveryPlace(): boolean {
    const { originId, destinationId } = this.value();
    const complete = [originId, destinationId, ...this.stops().map((s) => s.locationId)].every(
      Boolean,
    );
    if (!complete) {
      this.saveError.set(MISSING_PLACE_MESSAGE);
    }
    return complete;
  }

  private stopRequests(): RouteStopRequest[] {
    return this.stops().map(({ locationId, overnight }) => ({ locationId, overnight }));
  }

  private save() {
    const value = this.value();
    const stops = this.stopRequests();
    const body: SaveRouteRequest = {
      name: value.name.trim() || null,
      originId: value.originId,
      destinationId: value.destinationId,
      distanceKm: value.calculate ? null : value.distanceKm,
      estimatedMinutes: value.calculate ? null : value.estimatedMinutes,
      ...(stops.length > 0 && { stops }),
      ...(value.calculate && { calculate: true }),
      ...(value.calculate && this.legTolls().length > 0 && { legTolls: this.legTolls() }),
    };
    return this.id !== null ? this.service.update(this.id, body) : this.service.create(body);
  }

  private showSaveError(error: unknown, fallback: string): void {
    const result = toSaveError(error, FIELDS, fallback);
    this.serverErrors.set(result.fieldErrors);
    // These have no single control, so they are shown in the notice.
    const general = ['stops', 'calculate', 'legTolls'].flatMap((f) => result.fieldErrors[f] ?? []);
    this.saveError.set(general.length > 0 ? general.join(' ') : result.message);
  }
}
