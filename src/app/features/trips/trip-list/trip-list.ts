import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { PagedResponse } from '../../../shared/models/paged-response';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../shared/ui/data-table/data-table.model';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { DriversService } from '../../drivers/drivers.service';
import { RoutesService } from '../../routes/routes.service';
import { VehiclesService } from '../../vehicles/vehicles.service';
import { OdometerForm } from '../odometer-form/odometer-form';
import { TripForm } from '../trip-form/trip-form';
import {
  SaveTripRequest,
  SetOdometerRequest,
  TRIP_STATUS_LABELS,
  Trip,
  TripOption,
  TripQuery,
} from '../trip.model';
import { TripsService } from '../trips.service';

type Editor = { kind: 'trip'; trip: Trip | null } | { kind: 'odometer'; trip: Trip };

const PAGE_SIZE = 20;
const OPTIONS_SIZE = 100;
const DEFAULT_ERROR = 'No se pudo guardar el viaje. Intenta de nuevo.';
const FIELDS = [
  'date',
  'driverId',
  'vehicleId',
  'routeId',
  'odometerStart',
  'odometerEnd',
  'explanation',
];

@Component({
  imports: [ApiErrorNotice, DataTable, OdometerForm, PageHeader, Pagination, TripForm],
  selector: 'app-trip-list',
  styleUrl: './trip-list.scss',
  templateUrl: './trip-list.html',
})
export class TripList {
  private readonly service = inject(TripsService);
  private readonly driversService = inject(DriversService);
  private readonly vehiclesService = inject(VehiclesService);
  private readonly routesService = inject(RoutesService);
  private readonly selectedCompany = inject(SelectedCompanyService);

  protected readonly from = signal('');
  protected readonly to = signal('');
  protected readonly driverId = signal('');
  protected readonly page = signal(1);
  protected readonly editor = signal<Editor | null>(null);
  protected readonly saving = signal(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly fieldErrors = signal<Record<string, string[]>>({});

  protected readonly query = computed<TripQuery>(() => ({
    from: this.from() || undefined,
    to: this.to() || undefined,
    driverId: this.driverId() || undefined,
    page: this.page(),
    pageSize: PAGE_SIZE,
  }));
  protected readonly trips = rxResource({
    params: () => ({ query: this.query(), companyId: this.selectedCompany.companyId() }),
    stream: ({ params }) => this.service.list(params.query),
  });
  private readonly lastPage = linkedSignal<
    PagedResponse<Trip> | undefined,
    PagedResponse<Trip> | undefined
  >({
    source: () => (this.trips.hasValue() ? this.trips.value() : undefined),
    computation: (current, previous) => current ?? previous?.value,
  });
  protected readonly items = computed(() => this.lastPage()?.items ?? []);
  protected readonly total = computed(() => this.lastPage()?.total ?? 0);
  protected readonly failed = computed(() => this.trips.error() !== undefined);

  private readonly drivers = rxResource({ stream: () => this.driversService.list() });
  private readonly vehicles = rxResource({
    stream: () => this.vehiclesService.list({ page: 1, pageSize: OPTIONS_SIZE }),
  });
  private readonly routes = rxResource({
    stream: () => this.routesService.list({ page: 1, pageSize: OPTIONS_SIZE }),
  });
  protected readonly driverOptions = computed<TripOption[]>(() =>
    this.drivers.hasValue() ? this.drivers.value().map((d) => ({ id: d.id, name: d.name })) : [],
  );
  protected readonly vehicleOptions = computed<TripOption[]>(() =>
    this.vehicles.hasValue()
      ? this.vehicles
          .value()
          .items.filter((v) => v.active)
          .map((v) => ({ id: v.id, name: v.plate }))
      : [],
  );
  protected readonly routeOptions = computed<TripOption[]>(() =>
    this.routes.hasValue()
      ? this.routes
          .value()
          .items.filter((r) => r.active)
          .map((r) => ({ id: r.id, name: r.name }))
      : [],
  );

  protected readonly columns: TableColumn<Trip>[] = [
    { id: 'date', header: 'Fecha', value: (t) => t.date, format: 'date' },
    { id: 'driver', header: 'Conductor', value: (t) => t.driverName },
    { id: 'vehicle', header: 'Vehículo', value: (t) => t.vehiclePlate },
    { id: 'route', header: 'Ruta', value: (t) => t.routeName },
    {
      id: 'planned',
      header: 'Km previstos',
      value: (t) => t.plannedKm,
      format: 'number',
      align: 'end',
    },
    { id: 'real', header: 'Km reales', value: (t) => t.realKm, format: 'number', align: 'end' },
    {
      id: 'deviation',
      header: 'Desviación (%)',
      value: (t) => t.deviationPercent,
      format: 'number',
      align: 'end',
    },
    {
      id: 'status',
      header: 'Estado',
      value: (t) => TRIP_STATUS_LABELS[t.status],
      format: 'badge',
      tone: (t) => (t.status === 'NeedsExplanation' ? 'warning' : 'info'),
    },
  ];
  protected readonly actions: TableAction<Trip>[] = [
    { id: 'odometer', label: 'Odómetro' },
    { id: 'edit', label: 'Editar' },
  ];
  protected readonly trackById = (trip: Trip): string => trip.id;

  protected setFilter(filter: 'from' | 'to' | 'driverId', value: string): void {
    this[filter].set(value);
    this.page.set(1);
  }

  protected open(editor: Editor | null): void {
    this.saveError.set(null);
    this.fieldErrors.set({});
    this.editor.set(editor);
  }

  protected onAction(event: TableActionEvent<Trip>): void {
    this.open({ kind: event.actionId === 'odometer' ? 'odometer' : 'trip', trip: event.row });
  }

  protected saveTrip(request: SaveTripRequest): void {
    const editor = this.editor();
    this.save(
      editor?.trip ? this.service.update(editor.trip.id, request) : this.service.create(request),
    );
  }

  protected saveOdometer(trip: Trip, request: SetOdometerRequest): void {
    this.save(this.service.setOdometer(trip.id, request));
  }

  private save(request: Observable<Trip>): void {
    if (this.saving()) {
      return;
    }
    this.saving.set(true);
    this.saveError.set(null);
    this.fieldErrors.set({});
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.editor.set(null);
        this.trips.reload();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        const result = toSaveError(error, FIELDS, DEFAULT_ERROR);
        this.fieldErrors.set(result.fieldErrors);
        this.saveError.set(result.message);
      },
    });
  }
}
