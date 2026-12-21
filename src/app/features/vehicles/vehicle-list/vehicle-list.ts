import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { SelectedCompanyService } from '../../../core/selected-company/selected-company.service';
import { ApiErrorNotice } from '../../../shared/api-error-notice/api-error-notice';
import { toSaveError } from '../../../shared/api-error-notice/save-error';
import { PagedResponse } from '../../../shared/models/paged-response';
import { ConfirmDialog } from '../../../shared/ui/confirm-dialog/confirm-dialog';
import { DataTable } from '../../../shared/ui/data-table/data-table';
import {
  TableAction,
  TableActionEvent,
  TableColumn,
} from '../../../shared/ui/data-table/data-table.model';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Pagination } from '../../../shared/ui/pagination/pagination';
import { Vehicle, VehicleQuery, kmPerDaySourceLabel, sourceLabel } from '../vehicle.model';
import { VehicleImport } from '../vehicle-import/vehicle-import';
import { VehiclesService } from '../vehicles.service';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

@Component({
  imports: [
    ApiErrorNotice,
    ConfirmDialog,
    DataTable,
    PageHeader,
    Pagination,
    RouterLink,
    VehicleImport,
  ],
  selector: 'app-vehicle-list',
  styleUrl: './vehicle-list.scss',
  templateUrl: './vehicle-list.html',
})
export class VehicleList {
  private readonly service = inject(VehiclesService);
  private readonly selectedCompany = inject(SelectedCompanyService);
  protected readonly title = computed(() => {
    const name = this.selectedCompany.companyName();
    return name ? `Vehículos de ${name}` : 'Vehículos';
  });
  private readonly router = inject(Router);
  private readonly searchInput = new Subject<string>();

  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly statusError = signal<string | null>(null);
  protected readonly confirming = signal<Vehicle | null>(null);
  protected readonly savingStatus = signal(false);
  protected readonly importing = signal(false);

  protected readonly query = computed<VehicleQuery>(() => ({
    search: this.search() || undefined,
    page: this.page(),
    pageSize: PAGE_SIZE,
  }));

  protected readonly vehicles = rxResource({
    params: () => ({ query: this.query(), companyId: this.selectedCompany.companyId() }),
    stream: ({ params }) => this.service.list(params.query),
  });

  // Keeps the last successful page while the next request is loading.
  private readonly lastPage = linkedSignal<
    PagedResponse<Vehicle> | undefined,
    PagedResponse<Vehicle> | undefined
  >({
    source: () => (this.vehicles.hasValue() ? this.vehicles.value() : undefined),
    computation: (current, previous) => current ?? previous?.value,
  });
  protected readonly items = computed(() => this.lastPage()?.items ?? []);
  protected readonly total = computed(() => this.lastPage()?.total ?? 0);
  protected readonly failed = computed(() => this.vehicles.error() !== undefined);

  protected readonly columns: TableColumn<Vehicle>[] = [
    { id: 'plate', header: 'Placa', value: (v) => v.plate },
    { id: 'status', header: 'Estado', value: (v) => (v.active ? 'Activo' : 'Baja') },
    { id: 'vehicle', header: 'Vehículo', value: (v) => `${v.brand} ${v.model}` },
    { id: 'year', header: 'Año', value: (v) => v.year },
    { id: 'fuel', header: 'Combustible', value: (v) => v.fuelTypeName },
    {
      id: 'tank',
      header: 'Tanque',
      value: (v) => v.tankLiters,
      format: 'liters',
      align: 'end',
    },
    {
      id: 'performance',
      header: 'Rendimiento (km/l)',
      value: (v) => v.combinedKmPerLiter,
      format: 'number',
      align: 'end',
    },
    {
      id: 'kmPerDay',
      header: 'Km/día',
      value: (v) => v.effectiveKmPerDay,
      format: 'number',
      align: 'end',
    },
    {
      id: 'kmPerDaySource',
      header: 'Origen km/día',
      value: (v) => kmPerDaySourceLabel(v.kmPerDaySource),
    },
    { id: 'tankSource', header: 'Origen tanque', value: (v) => sourceLabel(v.tankSource) },
    {
      id: 'performanceSource',
      header: 'Origen rendimiento',
      value: (v) => sourceLabel(v.performanceSource),
    },
  ];
  protected readonly actions: TableAction<Vehicle>[] = [
    { id: 'edit', label: 'Editar', visible: (v) => v.active },
    { id: 'deactivate', label: 'Dar de baja', variant: 'danger', visible: (v) => v.active },
    { id: 'reactivate', label: 'Reactivar', visible: (v) => !v.active },
  ];
  protected readonly trackById = (vehicle: Vehicle): string => vehicle.id;

  constructor() {
    this.searchInput
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((text) => {
        this.search.set(text.trim());
        this.page.set(1);
      });
  }

  protected refresh(): void {
    this.vehicles.reload();
  }

  protected onSearchInput(value: string): void {
    this.searchInput.next(value);
  }

  protected onAction(event: TableActionEvent<Vehicle>): void {
    if (event.actionId === 'edit') {
      void this.router.navigate(['/vehicles', event.row.id]);
      return;
    }

    if (event.actionId === 'deactivate') {
      this.statusError.set(null);
      this.confirming.set(event.row);
      return;
    }

    if (event.actionId === 'reactivate') {
      this.changeStatus(event.row, true);
    }
  }

  protected confirmDeactivate(): void {
    const vehicle = this.confirming();
    if (vehicle) {
      this.changeStatus(vehicle, false);
    }
  }

  protected cancelDeactivate(): void {
    this.confirming.set(null);
  }

  private changeStatus(vehicle: Vehicle, active: boolean): void {
    if (this.savingStatus()) {
      return;
    }
    this.savingStatus.set(true);
    this.statusError.set(null);
    this.service.setStatus(vehicle.id, { active }).subscribe({
      next: () => {
        this.savingStatus.set(false);
        this.confirming.set(null);
        this.vehicles.reload();
      },
      error: (error: unknown) => {
        this.savingStatus.set(false);
        this.confirming.set(null);
        const fallback = active
          ? 'No se pudo reactivar el vehículo. Intenta de nuevo.'
          : 'No se pudo dar de baja el vehículo. Intenta de nuevo.';
        this.statusError.set(toSaveError(error, [], fallback).message ?? fallback);
      },
    });
  }
}
