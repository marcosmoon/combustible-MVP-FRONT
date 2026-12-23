import { Component, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { rxResource } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { PagedResponse } from '../../../shared/models/paged-response';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../shared/ui/data-table/data-table.model';
import { ExportButton } from '../../../shared/ui/export-button/export-button';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { EVALUATION_TONES } from '../check-display';
import { AttachTicket } from '../attach-ticket/attach-ticket';
import { FuelLoadImport } from '../fuel-load-import/fuel-load-import';
import { VehiclesService } from '../../vehicles/vehicles.service';
import {
  FUEL_LOAD_AUTHORIZATION_LABELS,
  FUEL_LOAD_EVALUATION_LABELS,
  FUEL_LOAD_LINK_LABELS,
  FuelLoad,
  FuelLoadAuthorization,
  FuelLoadQuery,
} from '../fuel-load.model';
import { FuelLoadsService } from '../fuel-loads.service';

const PAGE_SIZE = 20;
const VEHICLE_OPTIONS_LIMIT = 100;

import { OptionsNotice } from '../../../shared/ui/options-notice/options-notice';

function asAuthorization(value: string): FuelLoadAuthorization | '' {
  return value === 'Authorized' || value === 'Unauthorized' ? value : '';
}

@Component({
  imports: [
    OptionsNotice,
    ExportButton,
    ApiErrorNotice,
    AttachTicket,
    DataTable,
    FuelLoadImport,
    PageHeader,
    Pagination,
    RouterLink,
  ],
  selector: 'app-fuel-load-list',
  styleUrl: './fuel-load-list.scss',
  templateUrl: './fuel-load-list.html',
})
export class FuelLoadList {
  private readonly service = inject(FuelLoadsService);
  private readonly vehiclesService = inject(VehiclesService);
  private readonly selectedCompany = inject(SelectedCompanyService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly initial = this.route.snapshot.queryParamMap;

  protected readonly title = computed(() => {
    const name = this.selectedCompany.companyName();
    return name ? `Cargas de ${name}` : 'Cargas';
  });

  // The filter belongs to one company: switching company clears it.
  protected readonly vehicleId = linkedSignal<string | null, string>({
    source: () => this.selectedCompany.companyId(),
    computation: (_, previous) => (previous ? '' : (this.initial.get('vehicleId') ?? '')),
  });
  protected readonly onlyAlerts = linkedSignal<string | null, boolean>({
    source: () => this.selectedCompany.companyId(),
    computation: (_, previous) => !previous && this.initial.get('onlyAlerts') === 'true',
  });
  protected readonly authorization = linkedSignal<string | null, FuelLoadAuthorization | ''>({
    source: () => this.selectedCompany.companyId(),
    computation: (_, previous) =>
      previous ? '' : asAuthorization(this.initial.get('authorization') ?? ''),
  });
  protected readonly page = signal(Number(this.initial.get('page')) || 1);

  // The URL keeps the filters, so coming back from a load shows the list as it was.
  private readonly keepInUrl = effect(() => {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        vehicleId: this.vehicleId() || null,
        authorization: this.authorization() || null,
        onlyAlerts: this.onlyAlerts() || null,
        page: this.page() > 1 ? this.page() : null,
      },
      replaceUrl: true,
    });
  });

  protected readonly query = computed<FuelLoadQuery>(() => ({
    vehicleId: this.vehicleId() || undefined,
    onlyAlerts: this.onlyAlerts() || undefined,
    authorization: this.authorization() || undefined,
    page: this.page(),
    pageSize: PAGE_SIZE,
  }));

  protected readonly exportLoads = (): Observable<Blob> => this.service.export(this.query());

  protected readonly loads = rxResource({
    params: () => ({ query: this.query(), companyId: this.selectedCompany.companyId() }),
    stream: ({ params }) => this.service.list(params.query),
  });

  protected readonly vehicles = rxResource({
    params: () => ({ companyId: this.selectedCompany.companyId() }),
    stream: () => this.vehiclesService.list({ page: 1, pageSize: VEHICLE_OPTIONS_LIMIT }),
  });
  protected readonly vehicleOptions = computed(() =>
    this.vehicles.hasValue() ? this.vehicles.value().items : [],
  );

  // Keeps the last successful page while the next request is loading.
  private readonly lastPage = linkedSignal<
    PagedResponse<FuelLoad> | undefined,
    PagedResponse<FuelLoad> | undefined
  >({
    source: () => (this.loads.hasValue() ? this.loads.value() : undefined),
    computation: (current, previous) => current ?? previous?.value,
  });
  protected readonly items = computed(() => this.lastPage()?.items ?? []);
  protected readonly total = computed(() => this.lastPage()?.total ?? 0);
  protected readonly emptyText = computed(() => {
    if (this.vehicleId() || this.authorization()) {
      return 'No hay cargas con estos filtros.';
    }
    return this.onlyAlerts() ? 'No hay cargas con alertas.' : 'Aún no hay cargas';
  });
  protected readonly failed = computed(() => this.loads.error() !== undefined);
  protected readonly vehiclesFailed = computed(() => this.vehicles.error() !== undefined);

  protected readonly columns: TableColumn<FuelLoad>[] = [
    { id: 'date', header: 'Fecha', value: (l) => l.loadDate, format: 'date' },
    { id: 'time', header: 'Hora', value: (l) => l.loadTime },
    { id: 'station', header: 'Estación', value: (l) => l.fuelStationName },
    { id: 'driver', header: 'Conductor', value: (l) => l.driverName },
    { id: 'vehicle', header: 'Vehículo', value: (l) => l.vehiclePlate },
    {
      id: 'status',
      header: 'Estado',
      value: (l) => FUEL_LOAD_LINK_LABELS[l.loadLink],
      format: 'badge',
      tone: () => 'warning',
    },
    {
      id: 'evaluation',
      header: 'Resultado',
      value: (l) => FUEL_LOAD_EVALUATION_LABELS[l.evaluation],
      format: 'badge',
      tone: (l) => EVALUATION_TONES[l.evaluation],
    },
    {
      id: 'authorization',
      header: 'Autorización',
      value: (l) => FUEL_LOAD_AUTHORIZATION_LABELS[l.authorization],
      format: 'badge',
      tone: (l) => (l.authorization === 'Unauthorized' ? 'alert' : 'success'),
    },
    {
      id: 'amount',
      header: 'Importe',
      value: (l) => l.amount,
      format: 'currency',
      align: 'end',
    },
    { id: 'liters', header: 'Litros', value: (l) => l.liters, format: 'liters', align: 'end' },
    {
      id: 'ticket',
      header: 'Ticket',
      value: (l) => (l.hasTicket ? 'Comprobado' : 'Pendiente'),
      format: 'badge',
      tone: (l) => (l.hasTicket ? 'success' : 'warning'),
    },
  ];
  protected readonly actions: TableAction<FuelLoad>[] = [
    {
      id: 'detail',
      label: 'Ver detalle',
      ariaLabel: (l) => `Ver el detalle de la carga del ${l.loadDate} en ${l.fuelStationName}`,
    },
    {
      id: 'attach-ticket',
      label: 'Adjuntar ticket',
      visible: (l) => !l.hasTicket,
      ariaLabel: (l) => `Adjuntar ticket a la carga del ${l.loadDate} en ${l.fuelStationName}`,
    },
  ];
  protected readonly trackById = (load: FuelLoad): string => load.id;

  protected readonly ticketTarget = signal<FuelLoad | null>(null);
  protected readonly importing = signal(false);

  protected onAction(event: TableActionEvent<FuelLoad>): void {
    if (event.actionId === 'attach-ticket') {
      this.ticketTarget.set(event.row);
    } else if (event.actionId === 'detail') {
      void this.router.navigate(['/fuel-loads', event.row.id]);
    }
  }

  protected onTicketAttached(): void {
    this.ticketTarget.set(null);
    this.loads.reload();
  }

  protected onOnlyAlertsChange(value: boolean): void {
    this.onlyAlerts.set(value);
    this.page.set(1);
  }

  protected onAuthorizationChange(value: string): void {
    this.authorization.set(asAuthorization(value));
    this.page.set(1);
  }

  protected onVehicleChange(value: string): void {
    this.vehicleId.set(value);
    this.page.set(1);
  }
}
