import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormField, form, max, maxLength, submit, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { FormFieldWrapper } from '../../../shared/ui/form-field/form-field';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import {
  Location,
  MAX_LOCATION_ADDRESS_LENGTH,
  PlaceCandidate,
  SaveLocationRequest,
} from '../../locations/location.model';
import { LocationsService } from '../../locations/locations.service';
import { vehicleLabel } from '../../vehicles/vehicle.model';
import { VehiclesService } from '../../vehicles/vehicles.service';
import { PlaceOption, PlacePicker } from '../place-picker/place-picker';
import { MapPoint, MapStation, RouteMap } from '../route-map/route-map';
import {
  FleetRoute,
  RouteLeg,
  RoutePreviewRequest,
  RouteStopRequest,
  SaveRouteRequest,
} from '../route.model';
import { RoutesService } from '../routes.service';

interface RouteFormValue {
  name: string;
  distanceKm: number | null;
  estimatedMinutes: number | null;
  calculate: boolean;
}

/** One place of the route: the first is the origin and the last the destination. */
interface Point extends RouteStopRequest {
  /** Stable identity so reordering keeps each control with its point. */
  key: number;
}

interface Search {
  key: number;
  busy: boolean;
  results: PlaceCandidate[] | null;
}

const EMPTY_VALUE: RouteFormValue = {
  name: '',
  distanceKm: null,
  estimatedMinutes: null,
  calculate: true,
};
const DEFAULT_ERROR = 'No se pudo guardar la ruta. Intenta de nuevo.';
const MISSING_PLACE_MESSAGE = 'Elige el origen, el destino y cada parada.';
const PREVIEW_ERROR = 'No se pudo calcular la ruta. Intenta de nuevo.';
const LOCATION_DEFAULT_ERROR = 'No se pudo usar ese lugar. Intenta de nuevo.';
const ALTERNATIVES_ERROR = 'No se pudieron buscar rutas alternas. Intenta de nuevo.';
const SORT_ERROR = 'No se pudieron ordenar las paradas. Intenta de nuevo.';
const SEARCH_ERROR = 'No se pudo buscar la dirección. Intenta de nuevo.';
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
    distanceKm: route.distanceKm,
    estimatedMinutes: route.estimatedMinutes,
    calculate: route.distanceSource === 'Provider',
  };
}

function ignoreOvernight(key: string, value: unknown): unknown {
  return key === 'overnight' ? undefined : value;
}

import { OptionsNotice } from '../../../shared/ui/options-notice/options-notice';

@Component({
  imports: [
    OptionsNotice,
    ApiErrorNotice,
    CurrencyPipe,
    DecimalPipe,
    FormField,
    FormFieldWrapper,
    PageHeader,
    PlacePicker,
    RouteMap,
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
  protected readonly vehicleLabel = vehicleLabel;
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

  protected readonly mapConfig = rxResource({ stream: () => this.service.mapConfig() });
  /** Without a key the screen still works, only the map is missing. */
  protected readonly browserKey = computed(() => {
    if (this.mapConfig.error()) {
      return null;
    }
    return this.mapConfig.hasValue() ? this.mapConfig.value().browserKey : undefined;
  });

  // Locations taken from the map while editing; the active catalog is read once.
  private readonly pickedLocations = signal<Location[]>([]);
  private readonly knownLocations = computed<Location[]>(() => [
    ...this.pickedLocations(),
    ...(this.locations.hasValue() ? this.locations.value().items : []),
  ]);
  protected readonly options = computed<PlaceOption[]>(() => {
    const route = this.existingRoute();
    const saved: PlaceOption[] = route
      ? [
          { id: route.originId, name: route.originName },
          { id: route.destinationId, name: route.destinationName },
          ...route.stops.map((s) => ({ id: s.locationId, name: s.locationName })),
        ]
      : [];
    const all: PlaceOption[] = [...this.knownLocations(), ...saved];
    return all.filter((option, index) => all.findIndex((o) => o.id === option.id) === index);
  });

  private nextKey = 0;
  private newPoint(locationId = '', overnight = false): Point {
    return { key: this.nextKey++, locationId, overnight };
  }

  protected readonly points = linkedSignal<FleetRoute | null, Point[]>({
    source: this.existingRoute,
    computation: (route) =>
      route
        ? [
            this.newPoint(route.originId),
            ...route.stops.map((s) => this.newPoint(s.locationId, s.overnight)),
            this.newPoint(route.destinationId),
          ]
        : [this.newPoint(), this.newPoint()],
  });

  protected readonly search = signal<Search | null>(null);
  protected readonly dragged = signal<number | null>(null);
  protected readonly saveError = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string[]>>({});

  private readonly value = linkedSignal<FleetRoute | null, RouteFormValue>({
    source: this.existingRoute,
    computation: (route) => (route ? toFormValue(route) : { ...EMPTY_VALUE }),
  });

  protected readonly form = form(this.value, (path) => {
    maxLength(path.name, MAX_NAME_LENGTH, { message: 'Máximo 100 caracteres.' });
    validate(path.distanceKm, ({ value, valueOf }) => {
      const distance = value();
      if (distance === null) {
        return valueOf(path.calculate) ? undefined : { kind: 'required' };
      }
      return distance <= 0 ? { kind: 'positive', message: 'Debe ser mayor a 0.' } : undefined;
    });
    validate(path.estimatedMinutes, ({ value }) => {
      const minutes = value();
      return minutes !== null && (!Number.isInteger(minutes) || minutes <= 0)
        ? { kind: 'positive', message: 'Debe ser un número entero mayor a 0.' }
        : undefined;
    });
    max(path.distanceKm, MAX_DISTANCE_KM, { message: 'Máximo 99,999.99 km.' });
  });

  /** Changing any place invalidates the captured tolls. */
  private readonly pathKey = computed(() =>
    this.points()
      .map((p) => p.locationId)
      .join('|'),
  );
  protected readonly vehicleId = signal('');
  protected readonly legTolls = linkedSignal<string, (number | null)[]>({
    source: this.pathKey,
    computation: () => [],
  });

  /** Way chosen for each leg. A saved route starts with the ways it was saved with. */
  protected readonly choices = linkedSignal<string, (number | null)[]>({
    source: this.pathKey,
    computation: (key) => {
      const route = this.existingRoute();
      if (route?.distanceSource !== 'Provider') {
        return [];
      }
      const saved = [route.originId, ...route.stops.map((s) => s.locationId), route.destinationId];
      return saved.join('|') === key ? route.legs.map((leg) => leg.distanceKm) : [];
    },
  });
  protected readonly alternatives = linkedSignal<
    string,
    { leg: number; busy: boolean; options: RouteLeg[] } | null
  >({
    source: this.pathKey,
    computation: () => null,
  });

  protected showAlternatives(leg: number): void {
    const points = this.points();
    this.alternatives.set({ leg, busy: true, options: [] });
    this.saveError.set(null);
    this.service.alternatives(points[leg].locationId, points[leg + 1].locationId).subscribe({
      next: (options) => {
        if (this.alternatives()?.leg === leg) {
          this.alternatives.set({ leg, busy: false, options });
        }
      },
      error: (error: unknown) => {
        this.alternatives.set(null);
        const result = toSaveError(error, FIELDS, ALTERNATIVES_ERROR);
        this.saveError.set(
          result.fieldErrors['calculate']?.join(' ') ?? result.message ?? ALTERNATIVES_ERROR,
        );
      },
    });
  }

  protected chooseAlternative(index: number): void {
    const open = this.alternatives();
    const option = open?.options[index];
    if (!open || !option) {
      return;
    }
    const size = Math.max(this.choices().length, open.leg + 1);
    this.choices.update((list) =>
      Array.from({ length: size }, (_, i) =>
        i === open.leg ? option.distanceKm : (list[i] ?? null),
      ),
    );
  }

  /** Lines of the ways not chosen, drawn in gray. */
  protected readonly otherLines = computed(() =>
    (this.alternatives()?.options ?? []).map((o) => o.polyline ?? ''),
  );

  private readonly previewRequest = computed<RoutePreviewRequest | undefined>(
    () => {
      const points = this.points();
      if (!this.value().calculate || points.some((p) => !p.locationId)) {
        return undefined;
      }
      return {
        originId: points[0].locationId,
        destinationId: points[points.length - 1].locationId,
        stops: this.stopRequests(),
        vehicleId: this.vehicleId() || null,
        ...this.chosenWays(),
      };
    },
    // Only a change of places or vehicle asks the provider again: it charges per request.
    {
      equal: (a, b) => JSON.stringify(a, ignoreOvernight) === JSON.stringify(b, ignoreOvernight),
    },
  );
  protected readonly preview = rxResource({
    params: () => this.previewRequest(),
    stream: ({ params }) => this.service.preview(params),
  });
  protected readonly result = computed(() =>
    this.preview.hasValue() ? this.preview.value() : null,
  );
  protected readonly previewError = computed(() => {
    const error = this.preview.error();
    if (!error) {
      return null;
    }
    const result = toSaveError(error.cause ?? error, FIELDS, PREVIEW_ERROR);
    const fields = Object.values(result.fieldErrors).flat();
    return fields.length > 0 ? fields.join(' ') : (result.message ?? PREVIEW_ERROR);
  });

  protected readonly mapPoints = computed<MapPoint[]>(() =>
    this.points().flatMap((point, index, points) => {
      // A round trip ends where it starts: one marker is enough.
      if (index === points.length - 1 && point.locationId === points[0].locationId) {
        return [];
      }
      const location = this.knownLocations().find((l) => l.id === point.locationId);
      return location?.latitude != null && location.longitude != null
        ? [
            {
              lat: location.latitude,
              lng: location.longitude,
              label: this.mark(index),
              title: location.name,
            },
          ]
        : [];
    }),
  );
  protected readonly mapStations = computed<MapStation[]>(() =>
    (this.result()?.stations ?? []).map((s) => ({
      lat: s.latitude,
      lng: s.longitude,
      title: s.price === null ? s.name : `${s.name} · $${s.price.toFixed(2)}`,
    })),
  );
  protected readonly mapLines = computed(() =>
    (this.result()?.legs ?? []).flatMap((leg) => (leg.polyline ? [leg.polyline] : [])),
  );

  protected errorsFor(field: string): string[] {
    return this.serverErrors()[field] ?? [];
  }

  /** A is the start, B the end and the stops are numbered. */
  protected mark(index: number): string {
    if (index === 0) {
      return 'A';
    }
    return index === this.points().length - 1 ? 'B' : String(index);
  }

  protected pointLabel(index: number): string {
    if (index === 0) {
      return 'Origen';
    }
    return index === this.points().length - 1 ? 'Destino' : `Parada ${index}`;
  }

  protected nameOf(locationId: string): string {
    return this.options().find((o) => o.id === locationId)?.name ?? '';
  }

  /** Stops go before the last point, which stays as the end of the route. */
  protected addStop(): void {
    this.points.update((list) => [...list.slice(0, -1), this.newPoint(), list[list.length - 1]]);
  }

  protected readonly sorting = signal(false);
  protected readonly canSort = computed(() => {
    const points = this.points();
    return points.length > 3 && points.slice(0, -1).every((p) => p.locationId);
  });

  protected sortStops(): void {
    const points = this.points();
    const stops = points.slice(1, -1);
    this.sorting.set(true);
    this.saveError.set(null);
    this.service
      .sortStops(
        points[0].locationId,
        stops.map((s) => s.locationId),
      )
      .subscribe({
        next: ({ stopIds }) => {
          this.sorting.set(false);
          const pending = [...stops];
          const sorted = stopIds.flatMap((id) => {
            const index = pending.findIndex((s) => s.locationId === id);
            return index < 0 ? [] : pending.splice(index, 1);
          });
          this.points.set([points[0], ...sorted, ...pending, points[points.length - 1]]);
        },
        error: (error: unknown) => {
          this.sorting.set(false);
          this.saveError.set(toSaveError(error, [], SORT_ERROR).message ?? SORT_ERROR);
        },
      });
  }

  protected updatePoint(key: number, change: Partial<RouteStopRequest>): void {
    this.points.update((list) => list.map((p) => (p.key === key ? { ...p, ...change } : p)));
  }

  protected removePoint(key: number): void {
    this.points.update((list) => list.filter((p) => p.key !== key));
  }

  protected movePoint(from: number, to: number): void {
    this.points.update((list) => {
      const next = [...list];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });
  }

  protected drop(event: DragEvent, to: number): void {
    event.preventDefault();
    const from = this.dragged();
    this.dragged.set(null);
    if (from !== null && from !== to) {
      this.movePoint(from, to);
    }
  }

  protected searchPlaces(key: number, query: string): void {
    this.search.set({ key, busy: true, results: null });
    this.locationsService.search(query).subscribe({
      next: (results) => {
        if (this.search()?.key === key) {
          this.search.set({ key, busy: false, results });
        }
      },
      error: (error: unknown) => {
        this.search.set(null);
        this.saveError.set(toSaveError(error, [], SEARCH_ERROR).message ?? SEARCH_ERROR);
      },
    });
  }

  protected choosePlace(key: number, place: PlaceCandidate): void {
    this.search.set(null);
    this.saveError.set(null);
    const request: SaveLocationRequest = {
      name: place.name,
      state: place.state ?? null,
      municipality: null,
      address: place.address?.slice(0, MAX_LOCATION_ADDRESS_LENGTH) ?? null,
      latitude: place.latitude,
      longitude: place.longitude,
      placeId: place.placeId,
    };
    this.locationsService.fromPlace(request).subscribe({
      next: (location) => {
        this.pickedLocations.update((list) => [...list, location]);
        this.updatePoint(key, { locationId: location.id });
      },
      error: (error: unknown) => {
        const result = toSaveError(error, [], LOCATION_DEFAULT_ERROR);
        this.saveError.set(result.message ?? LOCATION_DEFAULT_ERROR);
      },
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

  /** An empty point would reach the API as an empty id. */
  private hasEveryPlace(): boolean {
    const complete = this.points().every((p) => p.locationId);
    if (!complete) {
      this.saveError.set(MISSING_PLACE_MESSAGE);
    }
    return complete;
  }

  private chosenWays(): { legDistancesKm?: (number | null)[] } {
    const choices = this.choices();
    return choices.some((km) => km !== null) ? { legDistancesKm: choices } : {};
  }

  private stopRequests(): RouteStopRequest[] {
    return this.points()
      .slice(1, -1)
      .map(({ locationId, overnight }) => ({ locationId, overnight }));
  }

  private save() {
    const value = this.value();
    const stops = this.stopRequests();
    const body: SaveRouteRequest = {
      name: value.name.trim() || null,
      originId: this.points()[0].locationId,
      destinationId: this.points()[this.points().length - 1].locationId,
      distanceKm: value.calculate ? null : value.distanceKm,
      estimatedMinutes: value.calculate ? null : value.estimatedMinutes,
      ...(stops.length > 0 && { stops }),
      ...(value.calculate && { calculate: true }),
      ...(value.calculate && this.chosenWays()),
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
